import { Html, useGLTF } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { resolveAnatomicalColor } from '../data/anatomyPalette';
import { isVerifiedInternalOrgan } from '../data/anatomyRegistry';
import { computeMeshEffects, EFFECTS_MAP } from '../data/effectsMap';
import { isConnectiveTissueMesh } from '../data/muscleRegistry';
import { findOrganGroupByMesh } from '../data/organGroups';
import systemsJson from '../../public/models/systems.json';
import { useAppStore } from '../stores/useAppStore';
import { useCameraStore } from '../stores/useCameraStore';
import {
  type BodyViewMode,
  type LayerPresetId,
  useExplorerStore,
  Z_SYSTEMS,
  type ZSystemId,
} from '../stores/useExplorerStore';
import {
  extractSceneAnchors,
  ORGANS_META,
  useAnatomyAnchorStore,
} from '../utils/anatomyAnchors';
import {
  type ArmIkPose,
  computeMandibleTmjPivot,
  type FingerPoseMap,
  PINCH_REL_WRIST,
} from '../utils/armIk';
import {
  buildCanonSet,
  canon,
  computeUnionPivot,
  ensureBaselineTransforms,
  getByCanon,
  hasMesh,
  recenterPivots,
  restoreBaselineTransforms,
  restoreNames,
} from '../utils/meshNames';
import type { RegionalMorphInfluences } from '../utils/skinWeightMorph';
import { enhanceMuscleTendonColors } from '../utils/muscleContourEnhancer';
import { getProceduralPbrMaps } from '../utils/proceduralPbrMaps';
import { useBodyMorph, type BodyMorphOutput } from '../hooks/useBodyMorph';
import {
  applyBodyMorphShader,
  createBodyMorphUniforms,
  stepBodyMorphUniforms,
  type BodyMorphShaderUniforms,
} from '../utils/bodyMorphShader';
import { getAnatomyModelSpec } from '../data/anatomyModelRegistry';
import {
  type AnatomyFocusMode,
  classifyMeshForFocusMode,
  FOCUS_ROLE_STYLES,
} from '../utils/anatomyFocusMaterials';
import { OpenAnatomyFemaleBody } from './OpenAnatomyFemaleBody';
import type { PatientSex } from '../types';
import type { EvaluatedMeshOverride } from '../utils/treatmentEngine';

// Use local Draco decoder for all Z-Anatomy GLBs
useGLTF.setDecoderPath('/draco/');

const HEART_MESHES = buildCanonSet(['Left ventricle', 'Right ventricle', 'Left atrium', 'Right atrium']);
const LUNG_MESHES = buildCanonSet([
  'Superior lobe of right lung',
  'Middle lobe of right lung',
  'Inferior lobe of right lung',
  'Superior lobe of left lung',
  'Inferior lobe of left lung',
]);

const STRAY_FOOT_LEG_RX =
  /foot|plantar|hallucis|fibular|ankle|biceps femoris|extensor digitorum (brevis|longus)|flexor digitorum (brevis|longus)|sesamoid/i;

const RESPIRATORY_RX = /lung|bronch|trachea|larynx|cricoid|thyroid cartilage|arytenoid|epiglottis/i;
const DIGESTIVE_RX = /oesophagus|stomach|duodenum|jejunum|ileum|colon|rectum|liver|gallbladder|pancreas|tongue|pharynx|palate|uvula|parotid|submandibular|sublingual/i;
const URINARY_RX = /kidney|renal|ureter|urinary bladder|urethra/i;
const JAW_TEETH_RX = /mandible|canine|gingiva/i;
const BILATERAL_MOUTH_SKELETON_RX = /incisor|canine|premolar|molar|maxilla|palatine bone|arytenoid/i;
const MOUTH_OVERLAP_HIDE_RX = /parotideomasseteric region|submandibular triangle|uvula of vermis/i;
const CHEEK_LIP_MUSCLE_HIDE_RX = /buccinator|orbicularis oris|risorius/i;
const LOWER_TEETH_RX = /^Lower\s+(incisor|canine|premolar|molar|lateral|medial|first|second)/i;
const SHARED_TMJ_PIVOT = new THREE.Vector3(0, 1.565, 0.015);

const ARM_RIGHT_WRAP_HIDE_RX = /fascia|bursa|intermuscular septum/i;

function classifyArmRightMesh(name: string): 'stray' | 'bone' | 'vessel' | 'nerve' | 'muscle' {
  if (STRAY_FOOT_LEG_RX.test(name)) return 'stray';
  if (/humerus|radius|ulna|bone|phalanx|carpal|metacarpal/i.test(name)) return 'bone';
  if (/arter(y|ies)|vein|venous|arch|anastomosis|network/i.test(name)) return 'vessel';
  if (/nerve|cutaneous/i.test(name)) return 'nerve';
  return 'muscle';
}

function buildAnatomicalMaterial(
  srcMat: THREE.Material | undefined,
  meshName: string,
  systemId: ZSystemId,
  hasVertexColors: boolean,
  morphUniforms?: BodyMorphShaderUniforms
): THREE.Material {
  const std = srcMat as THREE.MeshStandardMaterial | undefined;
  const fallbackColor =
    std && 'color' in std && std.color
      ? std.color.clone()
      : new THREE.Color('#CBD5E1');
  const bakedColor = resolveAnatomicalColor(meshName, systemId, fallbackColor);
  const map = std && 'map' in std ? std.map : null;
  const normalMap = std && 'normalMap' in std ? std.normalMap : null;
  const roughnessMap = std && 'roughnessMap' in std ? std.roughnessMap : null;
  const baseRoughness = std && typeof std.roughness === 'number' ? std.roughness : undefined;
  const baseMetalness = std && typeof std.metalness === 'number' ? std.metalness : 0.02;

  if (systemId === 'skin') {
    const skinMicro = getProceduralPbrMaps('skin');
    const skinMat = new THREE.MeshPhysicalMaterial({
      color: bakedColor,
      map,
      normalMap: normalMap ?? skinMicro.normalMap,
      normalScale: new THREE.Vector2(0.14, 0.14),
      roughnessMap: roughnessMap ?? skinMicro.roughnessMap,
      roughness: 0.56,
      metalness: 0.0,
      sheen: 0.42,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color('#FAD2BD'),
      vertexColors: false,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    if (morphUniforms) {
      applyBodyMorphShader(skinMat, morphUniforms, 'full', 0);
    }
    return skinMat;
  }

  if (systemId === 'organs' || systemId === 'ear') {
    const organMat =
      std && typeof std.clone === 'function'
        ? (() => {
          const cloned = std.clone();
          cloned.color.copy(bakedColor);
          cloned.vertexColors = hasVertexColors;
          cloned.roughness = baseRoughness ?? 0.34;
          cloned.metalness = baseMetalness;
          cloned.transparent = false;
          cloned.opacity = 1;
          return cloned;
        })()
        : new THREE.MeshStandardMaterial({
          color: bakedColor,
          map,
          normalMap,
          roughnessMap,
          roughness: baseRoughness ?? 0.34,
          metalness: baseMetalness,
          vertexColors: hasVertexColors,
          transparent: false,
          opacity: 1,
        });
    if (morphUniforms && systemId === 'organs') {
      applyBodyMorphShader(organMat, morphUniforms, 'visceral', 0);
    }
    return organMat;
  }

  if (systemId === 'vessels') {
    const vesselMat = new THREE.MeshPhysicalMaterial({
      color: bakedColor,
      map,
      normalMap,
      roughness: baseRoughness ?? 0.35,
      metalness: baseMetalness,
      clearcoat: 0.35,
      clearcoatRoughness: 0.25,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      vertexColors: hasVertexColors,
      transparent: true,
      opacity: 1,
    });
    if (morphUniforms) {
      applyBodyMorphShader(vesselMat, morphUniforms, 'visceral', 0);
    }
    return vesselMat;
  }

  if (systemId === 'muscles' || systemId === 'arm_right') {
    const isBone =
      systemId === 'arm_right' &&
      /humerus|radius|ulna|bone|phalanx|carpal|metacarpal/i.test(meshName);
    const isVessel =
      systemId === 'arm_right' &&
      /arter(y|ies)|vein|venous|arch|anastomosis|network/i.test(meshName);
    const isConnective = isConnectiveTissueMesh(meshName);
    if (isVessel) {
      return new THREE.MeshPhysicalMaterial({
        color: bakedColor,
        map,
        normalMap,
        roughness: 0.35,
        metalness: 0.02,
        clearcoat: 0.35,
        vertexColors: false,
        transparent: false,
        opacity: 1,
      });
    }
    const muscleMicro = getProceduralPbrMaps(isBone ? 'bone' : 'muscle');
    const muscleMat = new THREE.MeshPhysicalMaterial({
      color: !isBone && !isConnective && hasVertexColors ? new THREE.Color('#ffffff') : bakedColor,
      map,
      normalMap: normalMap ?? muscleMicro.normalMap,
      normalScale: new THREE.Vector2(isBone ? 0.16 : 0.24, isBone ? 0.16 : 0.24),
      roughnessMap: roughnessMap ?? muscleMicro.roughnessMap,
      roughness: isBone ? 0.58 : isConnective ? 0.52 : (baseRoughness ?? 0.42),
      metalness: baseMetalness,
      clearcoat: isBone || isConnective ? 0 : 0.16,
      clearcoatRoughness: 0.42,
      sheen: isBone || isConnective ? 0 : 0.25,
      sheenRoughness: 0.52,
      sheenColor: new THREE.Color('#f4b6b0'),
      vertexColors: !isBone && !isConnective && hasVertexColors,
      transparent: false,
      opacity: 1,
    });
    if (morphUniforms && !isBone) {
      applyBodyMorphShader(muscleMat, morphUniforms, 'full', 0);
    }
    return muscleMat;
  }

  const boneMicro = systemId === 'skeleton' ? getProceduralPbrMaps('bone') : null;
  const defaultMat = new THREE.MeshStandardMaterial({
    color: bakedColor,
    map,
    normalMap: normalMap ?? boneMicro?.normalMap ?? null,
    normalScale: new THREE.Vector2(0.16, 0.16),
    roughnessMap: roughnessMap ?? boneMicro?.roughnessMap ?? null,
    roughness: systemId === 'skeleton' ? 0.58 : (baseRoughness ?? 0.44),
    metalness: baseMetalness,
    vertexColors: hasVertexColors,
    transparent: true,
    opacity: 1,
  });
  if (morphUniforms && systemId === 'nervous') {
    applyBodyMorphShader(defaultMat, morphUniforms, 'visceral', 0);
  }
  return defaultMat;
}

function getMeshMaterials(mesh: THREE.Mesh): THREE.MeshStandardMaterial[] {
  return (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).filter(
    Boolean
  ) as THREE.MeshStandardMaterial[];
}

interface ZSystemMeshLayerProps {
  systemId: ZSystemId;
  url: string;
  visible: boolean;
  viewMode: BodyViewMode;
  systemsVisible: Record<ZSystemId, boolean>;
  internalFocus: boolean;
  skinOpacity: number;
  xrayAmount: number;
  wireframe: boolean;
  isolateOrgan: string | null;
  selectedOrganMesh: string | null;
  highlightMeshes?: string[];
  meshOverrides?: Record<string, EvaluatedMeshOverride>;
  clinicalFocusActive?: boolean;
  armPose?: ArmIkPose | null;
  fingerPose?: FingerPoseMap | null;
  jawOpenRad?: number;
  pinchWorldPosRef?: React.MutableRefObject<THREE.Vector3>;
  arteriesVisible?: boolean;
  veinsVisible?: boolean;
  heartFocusActive?: boolean;
  activeLayerPreset?: LayerPresetId;
  forceFullBody?: boolean;
  focusMode?: AnatomyFocusMode;
  morphUniforms?: BodyMorphShaderUniforms;
  onSelectMesh: (meshName: string, systemId: ZSystemId) => void;
}

function ZSystemMeshLayer({
  systemId,
  url,
  visible,
  viewMode,
  systemsVisible,
  internalFocus,
  skinOpacity,
  xrayAmount,
  wireframe,
  isolateOrgan,
  selectedOrganMesh,
  highlightMeshes = [],
  meshOverrides,
  clinicalFocusActive = false,
  armPose,
  fingerPose,
  jawOpenRad = 0,
  pinchWorldPosRef,
  arteriesVisible = true,
  veinsVisible = true,
  heartFocusActive = false,
  activeLayerPreset = 'full',
  forceFullBody = false,
  focusMode = 'none',
  morphUniforms,
  onSelectMesh,
}: ZSystemMeshLayerProps) {
  const gltf = useGLTF(url, '/draco/', true);
  const [hovered, setHovered] = useState<string | null>(null);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const heartPhaseRef = useRef(0);

  const { clonedScene, baseScales, heartPivot, lungPivot } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    restoreNames(clone);
    const isFemaleMarrow = url.includes('/female/');
    if (!isFemaleMarrow && systemId !== 'arm_right' && systemId !== 'mouth_throat') {
      recenterPivots(clone);
    }
    ensureBaselineTransforms(clone);
    const scales = new Map<string, THREE.Vector3>();
    const strayToRemove: THREE.Object3D[] = [];

    clone.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;

      if (systemId === 'arm_right') {
        if (STRAY_FOOT_LEG_RX.test(mesh.name)) {
          strayToRemove.push(mesh);
          return;
        }
        if (mesh.name.startsWith('HAND__') && mesh.geometry) {
          mesh.geometry.computeBoundingBox();
          if (mesh.geometry.boundingBox && mesh.geometry.boundingBox.min.y < 0.65) {
            strayToRemove.push(mesh);
            return;
          }
        }
      }

      scales.set(mesh.name, mesh.scale.clone());

      if (!mesh.geometry.attributes.normal) {
        mesh.geometry.computeVertexNormals();
      }

      if (
        (systemId === 'muscles' || (systemId === 'arm_right' && classifyArmRightMesh(mesh.name) === 'muscle')) &&
        !isConnectiveTissueMesh(mesh.name) &&
        mesh.geometry
      ) {
        enhanceMuscleTendonColors(
          mesh.geometry,
          mesh.name,
          resolveAnatomicalColor(mesh.name, systemId)
        );
      }

      const hasVertexColors = Boolean(mesh.geometry?.attributes?.color);
      if (systemId === 'skin') {
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.renderOrder = 10; // Always draw translucent skin after opaque internal organs
        // Let pointer raycasts pass through translucent skin shell onto internal organs
        mesh.raycast = () => { };
      } else if (systemId === 'vessels') {
        mesh.castShadow = false;
        mesh.receiveShadow = true;
      } else if (systemId === 'skeleton') {
        mesh.castShadow = false;
        mesh.receiveShadow = true;
      } else {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }

      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map((m) => {
          const built = buildAnatomicalMaterial(m, mesh.name, systemId, hasVertexColors, morphUniforms);
          if ('color' in built && built.color instanceof THREE.Color) {
            built.userData.baseColor = built.color.clone();
          }
          return built;
        });
      } else {
        const built = buildAnatomicalMaterial(mesh.material, mesh.name, systemId, hasVertexColors, morphUniforms);
        if ('color' in built && built.color instanceof THREE.Color) {
          built.userData.baseColor = built.color.clone();
        }
        mesh.material = built;
      }

      if (systemId === 'mouth_throat' && mesh.name === 'Mandible' && mesh.geometry) {
        const pivot = computeMandibleTmjPivot(mesh.geometry);
        mesh.userData.tmjPivot = pivot;
        SHARED_TMJ_PIVOT.copy(pivot);
        if (!mesh.userData.basePos) mesh.userData.basePos = mesh.position.clone();
      }
    });

    for (const bad of strayToRemove) {
      bad.parent?.remove(bad);
    }

    const hPivot = systemId === 'organs' ? computeUnionPivot(clone, HEART_MESHES) : null;
    const lPivot = systemId === 'organs' ? computeUnionPivot(clone, LUNG_MESHES) : null;

    return { clonedScene: clone, baseScales: scales, heartPivot: hPivot, lungPivot: lPivot };
  }, [gltf.scene, systemId, url, morphUniforms]);

  // Register real world-space mesh anchors for loaded systems
  useEffect(() => {
    if (
      systemId === 'organs' ||
      systemId === 'vessels' ||
      systemId === 'ear' ||
      systemId === 'mouth_throat' ||
      systemId === 'skeleton'
    ) {
      const extracted = extractSceneAnchors(clonedScene, 8);
      useAnatomyAnchorStore.getState().registerAnchors(extracted, systemId);
    }

    // ?debug=1 mesh verification against systems.json
    if (
      systemId === 'organs' &&
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('debug') === '1'
    ) {
      const allKnown = new Set(Object.values(systemsJson).flat());
      for (const spec of Object.values(EFFECTS_MAP)) {
        if (!spec) continue;
        for (const name of spec.organMeshNames) {
          if (!allKnown.has(name)) {
            console.warn(`[CarePal ?debug=1] Missing mesh "${name}" in systems.json for ${spec.metric}`);
          }
        }
      }
    }
  }, [clonedScene, systemId]);

  // Apply visibility, X-ray, wireframe, isolate-organ, heart-focus, artery/vein filter, and selection
  useEffect(() => {
    let loadedCount = 0;
    let visibleCount = 0;

    clonedScene.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      loadedCount += 1;
      const mesh = obj as THREE.Mesh;
      const mats = getMeshMaterials(mesh);

      const isIsolatedOut = Boolean(isolateOrgan && canon(isolateOrgan) !== canon(mesh.name));
      const armKind = systemId === 'arm_right' ? classifyArmRightMesh(mesh.name) : null;
      const isHeartChamber = systemId === 'organs' && hasMesh(HEART_MESHES, mesh.name);
      const isFadedByHeartFocus = heartFocusActive && !isHeartChamber;

      let partVisible = visible && (!isIsolatedOut || xrayAmount > 0.1);
      if (heartFocusActive && systemId !== 'organs') {
        partVisible = false;
      }
      if (systemId === 'vessels') {
        const isVein = /vein|vena|venous|sinus/i.test(mesh.name);
        if (isVein && !veinsVisible) partVisible = false;
        if (!isVein && !arteriesVisible) partVisible = false;
      }
      if (systemId === 'organs' && !heartFocusActive && !internalFocus && !forceFullBody) {
        if (activeLayerPreset === 'respiratory' && !RESPIRATORY_RX.test(mesh.name)) partVisible = false;
        else if (activeLayerPreset === 'digestive' && !DIGESTIVE_RX.test(mesh.name)) partVisible = false;
        else if (activeLayerPreset === 'urinary' && !URINARY_RX.test(mesh.name)) partVisible = false;
      }
      if (systemId === 'mouth_throat') {
        if (MOUTH_OVERLAP_HIDE_RX.test(mesh.name)) {
          partVisible = false;
        } else if (!internalFocus && !forceFullBody && !systemsVisible.mouth_throat) {
          // Keep Mandible & teeth visible whenever skull is shown; hide soft-tissue pharynx/glands
          if (!JAW_TEETH_RX.test(mesh.name)) partVisible = false;
        } else if (!internalFocus && !forceFullBody) {
          if (activeLayerPreset === 'respiratory' && !RESPIRATORY_RX.test(mesh.name)) partVisible = false;
          else if (activeLayerPreset === 'digestive' && !DIGESTIVE_RX.test(mesh.name)) partVisible = false;
        }
      }
      if (systemId === 'skeleton' && systemsVisible.mouth_throat && !systemsVisible.skeleton) {
        // When Mouth & Throat is enabled without full Skeleton, show bilateral teeth, maxilla, palate & arytenoids
        if (!BILATERAL_MOUTH_SKELETON_RX.test(mesh.name)) partVisible = false;
      }
      if (
        systemId === 'muscles' &&
        (systemsVisible.mouth_throat || forceFullBody || jawOpenRad > 0.01) &&
        CHEEK_LIP_MUSCLE_HIDE_RX.test(mesh.name)
      ) {
        // Prevent cheek/lip muscles from obscuring teeth when Mouth & Throat or jaw animation is active
        partVisible = false;
      }
      if (armKind === 'stray') {
        partVisible = false;
      } else if (armKind === 'bone') {
        partVisible = partVisible && (systemsVisible.skeleton || internalFocus);
      } else if (armKind === 'vessel') {
        const isArmVein = /vein|vena|venous|sinus/i.test(mesh.name);
        const vesselKindOn = isArmVein ? veinsVisible : arteriesVisible;
        partVisible = partVisible && (systemsVisible.vessels || internalFocus) && vesselKindOn;
      } else if (armKind === 'nerve') {
        partVisible = partVisible && systemsVisible.nervous && !internalFocus;
      } else if (armKind === 'muscle') {
        partVisible =
          partVisible &&
          systemsVisible.muscles &&
          !internalFocus &&
          !ARM_RIGHT_WRAP_HIDE_RX.test(mesh.name);
      }

      const focusRole = classifyMeshForFocusMode(mesh.name, systemId, focusMode, 'male');
      const focusStyle = focusRole ? FOCUS_ROLE_STYLES[focusRole] : null;
      if (focusStyle) {
        partVisible = partVisible && focusStyle.visible;
      }

      mesh.visible = partVisible;
      if (partVisible) visibleCount += 1;

      // Enforce strict pickability per mode:
      // - Skin is NEVER pickable
      // - Internal mode: ONLY verified internal organs (organs/ear) are pickable; muscles/bones/vessels are ignored
      // - Muscles mode: only skeletal muscles are pickable
      // - Skeleton mode: only bones are pickable
      const isPickable =
        partVisible &&
        systemId !== 'skin' &&
        (viewMode === 'internal'
          ? (systemId === 'organs' || systemId === 'ear') && isVerifiedInternalOrgan(mesh.name)
          : viewMode === 'muscles'
            ? (systemId === 'muscles' || armKind === 'muscle') && !isConnectiveTissueMesh(mesh.name)
            : viewMode === 'skeleton'
              ? systemId === 'skeleton' || armKind === 'bone' || /mandible|canine/i.test(mesh.name)
              : true);
      mesh.raycast = isPickable ? THREE.Mesh.prototype.raycast : () => { };

      const isArmMuscle = armKind === 'muscle';
      const isArmBone = armKind === 'bone';
      const isArmVessel = armKind === 'vessel';
      const isRibcage =
        systemId === 'skeleton' && /rib|costal cartilage|sternum|xiphoid/i.test(mesh.name);
      const isSubtleInternalContext = viewMode === 'internal' && !internalFocus;
      const isMouthToothOrJaw =
        systemId === 'skeleton' &&
        systemsVisible.mouth_throat &&
        BILATERAL_MOUTH_SKELETON_RX.test(mesh.name);
      const targetBaseOpacity =
        systemId === 'skin'
          ? skinOpacity
          : isMouthToothOrJaw
            ? 1
            : (systemId === 'skeleton' || isArmBone) && isSubtleInternalContext
              ? isRibcage
                ? 0.26
                : 0.36
              : (systemId === 'vessels' || isArmVessel) && isSubtleInternalContext
                ? systemsVisible.vessels
                  ? 0.72
                  : 0.26
                : isRibcage && internalFocus
                  ? 0.55
                  : (systemId === 'muscles' || isArmMuscle) && viewMode === 'internal'
                    ? 0.88
                    : 1;

      const selectedGroup = selectedOrganMesh ? findOrganGroupByMesh(selectedOrganMesh) : null;
      const isSelected = Boolean(
        selectedOrganMesh &&
        (canon(selectedOrganMesh) === canon(mesh.name) ||
          (selectedGroup && selectedGroup.meshNames.some((m) => canon(m) === canon(mesh.name))))
      );
      const isHighlighted = highlightMeshes.some((h) => canon(h) === canon(mesh.name));
      const isHovered = Boolean(hovered && canon(hovered) === canon(mesh.name));

      let effectiveOpacity = targetBaseOpacity;
      if (focusStyle) {
        effectiveOpacity = focusStyle.opacity;
      } else if (isFadedByHeartFocus) {
        effectiveOpacity = 0.06;
      } else if (isIsolatedOut) {
        effectiveOpacity = 0.08;
      } else if (xrayAmount > 0.05 && systemId !== 'skin') {
        effectiveOpacity = THREE.MathUtils.lerp(targetBaseOpacity, 0.18, xrayAmount);
      }

      const isOpaque = focusStyle
        ? focusStyle.opacity >= 0.99
        : systemId === 'skin'
          ? effectiveOpacity >= 0.92
          : effectiveOpacity >= 0.99;
      mesh.renderOrder =
        isOpaque ? 0 : systemId === 'skin' ? 10 : systemId === 'skeleton' || isArmBone ? 4 : 6;

      for (const mat of mats) {
        mat.wireframe = wireframe;
        mat.opacity = effectiveOpacity;
        mat.transparent = !isOpaque;
        mat.depthWrite = focusStyle ? focusStyle.depthWrite : isOpaque;

        if (isSelected) {
          // Subtle warm-white rim accent that preserves the organ's true anatomical color (never blue/purple)
          mat.emissive.copy(
            mat.userData.baseColor instanceof THREE.Color ? mat.userData.baseColor : mat.color
          );
          mat.emissiveIntensity = 0.16;
        } else if (isHighlighted) {
          mat.emissive.set('#38BDF8');
          mat.emissiveIntensity = 0.22;
        } else if (isHovered) {
          mat.emissive.copy(
            mat.userData.baseColor instanceof THREE.Color ? mat.userData.baseColor : mat.color
          );
          mat.emissiveIntensity = 0.1;
        } else {
          mat.emissiveIntensity = 0;
        }
        mat.needsUpdate = true;
      }
    });

    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('debug') === '1'
    ) {
      console.info(
        `[CarePal Layer] ${systemId}: ${visible ? 'ON' : 'OFF'} | Loaded meshes: ${loadedCount} | Visible meshes: ${visibleCount}`
      );
    }
  }, [
    clonedScene,
    visible,
    viewMode,
    systemsVisible,
    internalFocus,
    skinOpacity,
    xrayAmount,
    focusMode,
    wireframe,
    isolateOrgan,
    selectedOrganMesh,
    highlightMeshes,
    hovered,
    arteriesVisible,
    veinsVisible,
    heartFocusActive,
    activeLayerPreset,
    forceFullBody,
    jawOpenRad,
    systemId,
  ]);

  // Apply 2-bone IK rotations to arm_right PIVOT_* hierarchy, finger pivots & Mandible TMJ hinge
  useEffect(() => {
    if (systemId === 'arm_right') {
      const sh = clonedScene.getObjectByName('PIVOT_Shoulder_R');
      const el = clonedScene.getObjectByName('PIVOT_Elbow_R');
      const wr = clonedScene.getObjectByName('PIVOT_Wrist_R');
      const pose = armPose ?? { shoulderEuler: [0, 0, 0], elbowEuler: [0, 0, 0], wristEuler: [0, 0, 0] };
      if (sh) sh.rotation.set(...pose.shoulderEuler);
      if (el) el.rotation.set(...pose.elbowEuler);
      if (wr) wr.rotation.set(...pose.wristEuler);

      if (fingerPose) {
        for (const [jName, euler] of Object.entries(fingerPose)) {
          const jObj = clonedScene.getObjectByName(jName);
          if (jObj) jObj.rotation.set(...euler);
        }
      } else {
        clonedScene.traverse((o) => {
          if (o.name.startsWith('PIVOT_F')) o.rotation.set(0, 0, 0);
        });
      }
      if (wr && pinchWorldPosRef) {
        clonedScene.updateWorldMatrix(true, true);
        pinchWorldPosRef.current.copy(wr.localToWorld(PINCH_REL_WRIST.clone()));
      }
    }
    if (systemId === 'mouth_throat' || systemId === 'skeleton') {
      const mandible =
        systemId === 'mouth_throat'
          ? (clonedScene.getObjectByName('Mandible') as THREE.Mesh | undefined)
          : undefined;
      const pivot = (mandible?.userData.tmjPivot as THREE.Vector3 | undefined) ?? SHARED_TMJ_PIVOT;
      const xAxis = new THREE.Vector3(1, 0, 0);

      clonedScene.traverse((obj) => {
        if (!(obj as THREE.Mesh).isMesh) return;
        const mesh = obj as THREE.Mesh;
        const isJawOrLowerTooth =
          (systemId === 'mouth_throat' && (mesh.name === 'Mandible' || LOWER_TEETH_RX.test(mesh.name))) ||
          (systemId === 'skeleton' && LOWER_TEETH_RX.test(mesh.name));
        if (!isJawOrLowerTooth) return;

        const basePos = (mesh.userData.basePos as THREE.Vector3 | undefined) ?? mesh.position.clone();
        mesh.rotation.x = jawOpenRad;
        const offset = basePos.clone().sub(pivot);
        offset.applyAxisAngle(xAxis, jawOpenRad);
        mesh.position.copy(pivot).add(offset);
      });
    }
  }, [clonedScene, systemId, armPose, fingerPose, jawOpenRad, pinchWorldPosRef]);

  // Live vital-driven animations & emissive colors inside useFrame
  useFrame(({ clock }, delta) => {
    if (!visible) return;
    if (systemId === 'arm_right' && pinchWorldPosRef) {
      const wr = clonedScene.getObjectByName('PIVOT_Wrist_R');
      if (wr) {
        wr.updateWorldMatrix(true, false);
        pinchWorldPosRef.current.copy(wr.localToWorld(PINCH_REL_WRIST.clone()));
      }
    }
    const t = clock.getElapsedTime();
    const appState = useAppStore.getState();
    const expState = useExplorerStore.getState();
    const liveVitals = appState.vitals;
    const { perMesh } = computeMeshEffects(
      liveVitals,
      appState.activeInsightsCategory,
      appState.selectedVitalKey
    );
    const lerpAlpha = Math.min(1, delta * 8);
    const isHeartFocused = appState.selectedVitalKey === 'heartRate' || focusMode === 'HEART_RATE_FOCUS';
    const bpm = Math.max(35, Math.min(190, liveVitals.heartRate || 72));
    const speedMult = isHeartFocused ? Math.max(0.25, appState.heartAnimationSpeed || 1) : 1;
    heartPhaseRef.current = (heartPhaseRef.current + delta * (bpm / 60) * speedMult) % 1;
    const u = heartPhaseRef.current;
    // Atrial kick (0.82..1.0), Ventricular systole (0..0.32), Diastolic relaxation (0.32..0.82)
    const ventSystole = u < 0.32 ? Math.sin((u / 0.32) * Math.PI) : 0;
    const atrialSystole = u >= 0.82 ? Math.sin(((u - 0.82) / 0.18) * Math.PI) : 0;

    clonedScene.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      const name = mesh.name;
      const mats = getMeshMaterials(mesh);
      const mat = mats[0];
      if (!mat) return;

      // Heartbeat pulse about ONE union pivot H (systolic contraction + diastolic relaxation)
      if (systemId === 'organs' && hasMesh(HEART_MESHES, name)) {
        const baseScale = (mesh.userData.baseScale as THREE.Vector3 | undefined) ?? baseScales.get(name);
        const basePos = mesh.userData.basePos as THREE.Vector3 | undefined;
        const baseRot = mesh.userData.baseRot as THREE.Euler | undefined;
        if (baseScale) {
          if ((expState.heartbeatOn || focusMode === 'HEART_RATE_FOCUS') && heartPivot && basePos) {
            const isAtrium = /atrium/i.test(name);
            const chamberContract = isAtrium ? atrialSystole * 0.85 : ventSystole;
            const amp = isHeartFocused ? 0.055 : 0.036;
            const s = 1 - amp * chamberContract;
            mesh.position.copy(heartPivot).addScaledVector(basePos.clone().sub(heartPivot), s);
            mesh.scale.copy(baseScale).multiplyScalar(s);
          } else {
            if (basePos) mesh.position.copy(basePos);
            if (baseRot) mesh.rotation.copy(baseRot);
            mesh.scale.copy(baseScale);
          }
        }
      }

      // Breathing pulse about ONE lung union pivot (+2.5% gentle inhale)
      if (systemId === 'organs' && hasMesh(LUNG_MESHES, name)) {
        const baseScale = (mesh.userData.baseScale as THREE.Vector3 | undefined) ?? baseScales.get(name);
        const basePos = mesh.userData.basePos as THREE.Vector3 | undefined;
        const baseRot = mesh.userData.baseRot as THREE.Euler | undefined;
        if (baseScale) {
          if (expState.breathingOn && lungPivot && basePos) {
            const rr = Math.max(4, Math.min(60, appState.respiratoryRate || 16));
            const lowSpo2 = liveVitals.spo2 < 93;
            const rate = (rr / 60) * Math.PI * 2;
            const amp = lowSpo2 ? 0.02 : 0.026;
            const s = 1 + amp * (0.5 + 0.5 * Math.sin(t * rate));
            mesh.position.copy(lungPivot).addScaledVector(basePos.clone().sub(lungPivot), s);
            mesh.scale.copy(baseScale).multiplyScalar(s);
          } else {
            if (basePos) mesh.position.copy(basePos);
            if (baseRot) mesh.rotation.copy(baseRot);
            mesh.scale.copy(baseScale);
          }
        }
      }

      if (
        (selectedOrganMesh && canon(selectedOrganMesh) === canon(name)) ||
        (hovered && canon(hovered) === canon(name))
      ) {
        return;
      }

      const override = getByCanon(meshOverrides, name);
      if (override) {
        for (const m of mats) {
          if (override.emissive) {
            m.emissive.lerp(new THREE.Color(override.emissive), lerpAlpha);
            m.emissiveIntensity = THREE.MathUtils.lerp(
              m.emissiveIntensity,
              override.emissiveIntensity ?? 0.85,
              lerpAlpha
            );
          }
          if (override.color) {
            m.color.lerp(new THREE.Color(override.color), lerpAlpha);
          }
          if (override.opacity !== undefined) {
            m.opacity = THREE.MathUtils.lerp(m.opacity, override.opacity, lerpAlpha);
            m.transparent = override.opacity < 0.99;
            m.depthWrite = override.opacity >= 0.99;
          }
        }
        if (override.scale !== undefined) {
          const baseScale = baseScales.get(name);
          if (baseScale) {
            mesh.scale.copy(baseScale).multiplyScalar(override.scale);
          }
        }
        return;
      }

      if (clinicalFocusActive) {
        for (const m of mats) {
          m.opacity = THREE.MathUtils.lerp(m.opacity, 0.08, lerpAlpha);
          m.transparent = true;
          m.depthWrite = false;
          m.emissiveIntensity = THREE.MathUtils.lerp(m.emissiveIntensity, 0, lerpAlpha);
        }
        return;
      }

      // Thermal surface overlay on Skin
      if (systemId === 'skin') {
        const temp = liveVitals.bodyTemp;
        const isCold = temp <= 35.8;
        const isFever = temp >= 37.5;
        const baseSkinOpacity =
          isCold || isFever ? Math.max(skinOpacity, 0.14) : skinOpacity;
        mat.opacity = THREE.MathUtils.lerp(mat.opacity, baseSkinOpacity, lerpAlpha);
        if (isCold) {
          mat.color.lerp(new THREE.Color('#60A5FA'), lerpAlpha);
          mat.emissive.lerp(new THREE.Color('#3B82F6'), lerpAlpha);
          mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, 0.22, lerpAlpha);
        } else if (isFever) {
          const feverColor = temp >= 38.1 ? '#EF4444' : '#F59E0B';
          mat.color.lerp(new THREE.Color(feverColor), lerpAlpha);
          mat.emissive.lerp(new THREE.Color(feverColor), lerpAlpha);
          mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, temp >= 38.1 ? 0.28 : 0.16, lerpAlpha);
        } else {
          mat.color.lerp(new THREE.Color('#d9a98a'), lerpAlpha);
          mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, 0, lerpAlpha);
        }
        return;
      }

      // Restore original baseColor smoothly when no color override is active
      for (const m of mats) {
        if (m.userData.baseColor instanceof THREE.Color) {
          m.color.lerp(m.userData.baseColor, lerpAlpha);
        }
      }

      // Apply vital color glow from effectsMap (allow up to 0.55 on focused organs so contraction reads clearly)
      const fx = getByCanon(perMesh, name);
      if (fx) {
        const isActivityMuscle =
          appState.activeInsightsCategory === 'Activity' && systemId === 'muscles';
        const maxEmissive =
          systemId === 'organs'
            ? Math.min(isHeartFocused || appState.selectedVitalKey ? 0.55 : 0.22, fx.emissiveIntensity)
            : isActivityMuscle
              ? Math.min(0.32, fx.emissiveIntensity)
              : fx.emissiveIntensity;
        const cadenceHz = appState.walkingCadenceSpm ? appState.walkingCadenceSpm / 60 : 1.4;
        const pulse = isActivityMuscle
          ? liveVitals.steps > 0
            ? 0.75 + 0.25 * Math.sin(t * cadenceHz * Math.PI * 2)
            : 0.25
          : fx.status === 'critical'
            ? 1 + Math.sin(t * 5) * 0.2
            : 1;
        for (const m of mats) {
          m.emissive.lerp(new THREE.Color(fx.colorHex), lerpAlpha);
          m.emissiveIntensity = THREE.MathUtils.lerp(
            m.emissiveIntensity,
            maxEmissive * pulse,
            lerpAlpha
          );
        }
      } else {
        for (const m of mats) {
          m.emissiveIntensity = THREE.MathUtils.lerp(m.emissiveIntensity, 0, lerpAlpha);
        }
      }
    });
  });

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (systemId === 'skin') return;
    pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (systemId === 'skin') return;
    if (pointerDownPosRef.current) {
      const distMoved = Math.hypot(
        e.clientX - pointerDownPosRef.current.x,
        e.clientY - pointerDownPosRef.current.y
      );
      if (distMoved > 5) return; // Ignore camera drag releases
    }
    e.stopPropagation();
    const mesh = e.object as THREE.Mesh;
    if (viewMode === 'internal' && !isVerifiedInternalOrgan(mesh.name)) return;
    onSelectMesh(mesh.name, systemId);

    const box = new THREE.Box3().setFromObject(mesh);
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    const dist = Math.max(0.45, Math.max(size.x, size.y, size.z) * 2.2);
    useCameraStore
      .getState()
      .flyTo([center.x + dist * 0.35, center.y + dist * 0.15, center.z + dist], [
        center.x,
        center.y,
        center.z,
      ]);
  };

  const handleDoubleClick = (e: ThreeEvent<MouseEvent>) => {
    if (systemId === 'skin') return;
    if (viewMode === 'internal' && !isVerifiedInternalOrgan(e.object.name)) return;
    e.stopPropagation();
    const pt = e.point;
    useCameraStore
      .getState()
      .flyTo([pt.x + 0.26, pt.y + 0.08, pt.z + 0.56], [pt.x, pt.y, pt.z]);
  };

  return (
    <group visible={visible}>
      <primitive
        object={clonedScene}
        onPointerDown={handlePointerDown}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          if (systemId === 'skin') return;
          if (viewMode === 'internal' && !isVerifiedInternalOrgan(e.object.name)) return;
          e.stopPropagation();
          setHovered(e.object.name);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(null);
          document.body.style.cursor = 'auto';
        }}
      />
    </group>
  );
}

function HeartCoronaryOverlay({
  visible,
  onSelectHeart,
}: {
  visible: boolean;
  onSelectHeart: () => void;
}) {
  const gltf = useGLTF('/models/organs/organ_heart.glb');
  const heartCenter = ORGANS_META.heart.world_center_yup;
  const groupRef = useRef<THREE.Group>(null);

  const overlayScene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    restoreNames(clone);
    clone.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (!m.isMesh) return;
      // Hide the 4 chambers (already rendered by organs.glb) so only the 14 coronary/great vessels render
      if (hasMesh(HEART_MESHES, m.name)) {
        m.visible = false;
        m.raycast = () => { };
        return;
      }
      m.castShadow = true;
      m.receiveShadow = true;
      if (Array.isArray(m.material)) {
        m.material = m.material.map((mt) => mt.clone());
      } else if (m.material) {
        m.material = m.material.clone();
      }
    });
    return clone;
  }, [gltf.scene]);

  useFrame(({ clock }) => {
    if (!visible || !groupRef.current) return;
    const expState = useExplorerStore.getState();
    if (!expState.heartbeatOn) {
      groupRef.current.scale.setScalar(1);
      return;
    }
    const appState = useAppStore.getState();
    const liveVitals = appState.vitals;
    const isHeartFocused = appState.selectedVitalKey === 'heartRate';
    const bpm = Math.max(35, Math.min(190, liveVitals.heartRate || 72));
    const speedMult = isHeartFocused ? Math.max(0.25, appState.heartAnimationSpeed || 1) : 1;
    const t = clock.getElapsedTime();
    const hrvJitter = Math.sin(t * 1.7) * Math.min(0.12, (liveVitals.hrv || 50) / 600);
    const freq = (bpm / 60) * speedMult;
    const u = (t * freq + hrvJitter) % 1;
    const systole = u < 0.32 ? Math.sin((u / 0.32) * Math.PI) : 0;
    const amp = isHeartFocused ? 0.055 : 0.036;
    groupRef.current.scale.setScalar(1 - amp * systole);
  });

  if (!visible) return null;

  return (
    <group ref={groupRef} position={heartCenter}>
      <primitive
        object={overlayScene}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onSelectHeart();
        }}
      />
    </group>
  );
}

function AdiposeFatLayer({
  visible,
  skinUrl,
  morphUniforms,
}: {
  visible: boolean;
  skinUrl: string;
  morphUniforms: BodyMorphShaderUniforms;
}) {
  const gltf = useGLTF(skinUrl, '/draco/', true);
  const fatScene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    restoreNames(clone);
    if (!skinUrl.includes('/female/')) {
      recenterPivots(clone);
    }
    clone.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.renderOrder = 8;
      mesh.raycast = () => { };
      const mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#e6c15a'),
        roughness: 0.58,
        metalness: 0.0,
        transparent: true,
        opacity: 0.15,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
        side: THREE.FrontSide,
      });
      applyBodyMorphShader(mat, morphUniforms, 'full', -0.0025);
      mesh.material = mat;
    });
    return clone;
  }, [gltf.scene, skinUrl, morphUniforms]);

  if (!visible) return null;
  return <primitive object={fatScene} />;
}

interface ZAnatomyBodyProps {
  highlightMeshes?: string[];
  meshOverrides?: Record<string, EvaluatedMeshOverride>;
  clinicalFocusActive?: boolean;
  onBodyRootReady?: (root: THREE.Group | null) => void;
  armPose?: ArmIkPose | null;
  fingerPose?: FingerPoseMap | null;
  jawOpenRad?: number;
  pinchWorldPosRef?: React.MutableRefObject<THREE.Vector3>;
  hideSkinForArm?: boolean;
  internalFocus?: boolean;
  forceFullBody?: boolean;
  activityFocus?: boolean;
  focusMode?: AnatomyFocusMode;
  assemblyScale?: number;
  regionalMorph?: RegionalMorphInfluences;
  bodyMorph?: BodyMorphOutput;
  nurseMode?: 'external' | 'internal' | 'muscles' | 'skeleton';
  anatomicalSex?: PatientSex;
  children?: React.ReactNode;
}

export function ZAnatomyBody({
  highlightMeshes = [],
  meshOverrides,
  clinicalFocusActive = false,
  onBodyRootReady,
  armPose = null,
  fingerPose = null,
  jawOpenRad = 0,
  pinchWorldPosRef,
  hideSkinForArm = false,
  internalFocus = false,
  forceFullBody = false,
  activityFocus = false,
  focusMode = 'none',
  assemblyScale,
  regionalMorph: _regionalMorph,
  bodyMorph,
  nurseMode,
  anatomicalSex,
  children,
}: ZAnatomyBodyProps) {
  const {
    viewMode,
    systemsVisible,
    systemsMounted,
    skinOpacity,
    fatLayerVisible,
    xrayAmount,
    renderStyle,
    isolateOrgan,
    selectedOrganMesh,
    selectOrganMesh,
    arteriesVisible,
    veinsVisible,
    activeLayerPreset,
  } = useExplorerStore();
  const { profile, vitals, selectedVitalKey, assessments, activeAssessmentId } = useAppStore();
  const activeAssessment = assessments.find((a) => a.id === activeAssessmentId);
  const effectiveSex = anatomicalSex ?? activeAssessment?.sex ?? profile.sex;
  const modelSpec = getAnatomyModelSpec(effectiveSex);

  const prevSexRef = useRef(effectiveSex);
  useEffect(() => {
    if (prevSexRef.current !== effectiveSex) {
      prevSexRef.current = effectiveSex;
      const explorer = useExplorerStore.getState();
      explorer.selectOrganMesh(null, null);
      explorer.setIsolateOrgan(null);
    }
  }, [effectiveSex]);

  const fallbackMorph = useBodyMorph({
    heightCm: activeAssessment?.heightCm ?? profile.heightCm,
    weightKg: activeAssessment?.weightKg ?? profile.weightKg,
    sex: effectiveSex,
    ageYears: activeAssessment?.age ?? profile.age,
    waistCm: activeAssessment?.vitals.waistCm ?? null,
    hipCm: activeAssessment?.vitals.hipCm ?? null,
    chestCm: activeAssessment?.vitals.chestCm ?? null,
    bodyFatPct: activeAssessment ? null : profile.bodyFatPct,
  });
  const resolvedBodyMorph = bodyMorph ?? fallbackMorph;
  const resolvedScale = assemblyScale ?? resolvedBodyMorph.heightScale;

  const bodyRootRef = useRef<THREE.Group>(null);
  useEffect(() => {
    onBodyRootReady?.(bodyRootRef.current);
  });
  const morphUniforms = useMemo(() => createBodyMorphUniforms(), []);

  useFrame((_, delta) => {
    stepBodyMorphUniforms(
      morphUniforms,
      bodyRootRef.current,
      resolvedScale,
      resolvedBodyMorph.adiposity,
      resolvedBodyMorph.regionAmp,
      delta
    );
  });

  const nurseSystemsOverride: Partial<Record<ZSystemId, boolean>> | null = nurseMode
    ? nurseMode === 'external'
      ? { skin: true, organs: false, skeleton: false, muscles: false, vessels: false, arm_right: false, mouth_throat: false }
      : nurseMode === 'internal'
        ? { skin: true, organs: true, skeleton: true, muscles: false, vessels: true, arm_right: true, mouth_throat: false }
        : nurseMode === 'muscles'
          ? { skin: false, organs: false, skeleton: false, muscles: true, vessels: false, arm_right: true, mouth_throat: false }
          : { skin: false, organs: false, skeleton: true, muscles: false, vessels: false, arm_right: true, mouth_throat: true }
    : null;
  const effectiveSkinOpacity =
    nurseMode === 'external' ? 1.0 : nurseMode === 'internal' ? 0.09 : skinOpacity;
  const effectiveViewMode: BodyViewMode =
    nurseMode === 'muscles' ? 'muscles' : nurseMode === 'skeleton' ? 'skeleton' : viewMode;
  const tempAbnormal = vitals.bodyTemp <= 35.8 || vitals.bodyTemp >= 37.5;
  const heartFocusActive = selectedVitalKey === 'heartRate';
  const anyArmSystemVisible =
    (nurseSystemsOverride ? Boolean(nurseSystemsOverride.arm_right) : (
      systemsVisible.skeleton ||
      systemsVisible.muscles ||
      systemsVisible.vessels ||
      systemsVisible.nervous ||
      internalFocus ||
      forceFullBody
    ));
  const jawSkeletonActive = nurseSystemsOverride
    ? Boolean(nurseSystemsOverride.mouth_throat)
    : (systemsVisible.skeleton || forceFullBody) && !internalFocus;
  const mouthBilateralSkeletonNeeded = nurseMode ? false : systemsVisible.mouth_throat;
  const effectiveSystemsVisible = nurseSystemsOverride
    ? { ...systemsVisible, ...nurseSystemsOverride }
    : forceFullBody
      ? { ...systemsVisible, organs: true, skeleton: true, vessels: true }
      : systemsVisible;

  // Ensure baseline transforms are restored cleanly if focus/animation state changes
  useEffect(() => {
    void restoreBaselineTransforms;
  }, []);

  const showFatLayer =
    fatLayerVisible &&
    resolvedBodyMorph.adiposity > 0.05 &&
    (effectiveViewMode === 'internal' || effectiveViewMode === 'muscles') &&
    nurseMode !== 'external' &&
    nurseMode !== 'skeleton' &&
    !heartFocusActive &&
    !isolateOrgan &&
    !hideSkinForArm;

  if (effectiveSex === 'female' && modelSpec.completeness === 'available') {
    return (
      <Suspense
        fallback={
          <Html center>
            <div className="rounded-xl border border-sky-400/30 bg-[#081124]/95 px-4 py-2 text-xs font-semibold text-sky-200 shadow-xl backdrop-blur-md">
              Loading Female Reference Anatomy...
            </div>
          </Html>
        }
      >
        <OpenAnatomyFemaleBody
          key="female"
          highlightMeshes={highlightMeshes}
          meshOverrides={meshOverrides}
          hideSkinForArm={hideSkinForArm}
          internalFocus={internalFocus}
          forceFullBody={forceFullBody}
          activityFocus={activityFocus}
          focusMode={focusMode}
          assemblyScale={resolvedScale}
          bodyMorph={resolvedBodyMorph}
          nurseMode={nurseMode}
        >
          {children}
        </OpenAnatomyFemaleBody>
      </Suspense>
    );
  }

  if (modelSpec.completeness === 'missing') {
    return null;
  }

  return (
    <Suspense
      fallback={
        <Html center>
          <div className="rounded-xl border border-sky-400/30 bg-[#081124]/95 px-4 py-2 text-xs font-semibold text-sky-200 shadow-xl backdrop-blur-md">
            Loading Male Reference Anatomy...
          </div>
        </Html>
      }
    >
      <group key="male" ref={bodyRootRef} scale={resolvedScale}>
        {Z_SYSTEMS.map((sys) => {
          // Hide male-only reproductive layer for female/child profile (atlas has no female/pediatric repro meshes)
          if (sys.id === 'repro_male' && (effectiveSex === 'female' || effectiveSex === 'child')) return null;

          const skinThermalActive =
            sys.id === 'skin' && tempAbnormal && !hideSkinForArm && !internalFocus && !heartFocusActive;
          const armAutoNeeded = sys.id === 'arm_right' && anyArmSystemVisible;
          const jawAutoNeeded = sys.id === 'mouth_throat' && jawSkeletonActive;
          const skeletonMouthNeeded = sys.id === 'skeleton' && mouthBilateralSkeletonNeeded;
          const fullBodyNeeded =
            forceFullBody &&
            (sys.id === 'organs' ||
              sys.id === 'skeleton' ||
              sys.id === 'vessels' ||
              sys.id === 'arm_right' ||
              sys.id === 'mouth_throat');
          const activityNeeded =
            activityFocus && (sys.id === 'muscles' || sys.id === 'skeleton');
          const shouldMount = nurseSystemsOverride
            ? Boolean(nurseSystemsOverride[sys.id])
            : systemsMounted[sys.id] ||
            systemsVisible[sys.id] ||
            skinThermalActive ||
            armAutoNeeded ||
            jawAutoNeeded ||
            skeletonMouthNeeded ||
            fullBodyNeeded ||
            activityNeeded ||
            (heartFocusActive && sys.id === 'organs');
          if (!shouldMount) return null;

          const effectiveVisible = nurseSystemsOverride
            ? Boolean(nurseSystemsOverride[sys.id])
            : heartFocusActive
              ? sys.id === 'organs'
              : sys.id === 'skin' && hideSkinForArm
                ? false
                : skinThermalActive
                  ? true
                  : fullBodyNeeded || armAutoNeeded || jawAutoNeeded || skeletonMouthNeeded || activityNeeded
                    ? true
                    : internalFocus
                      ? sys.id === 'organs' ||
                      sys.id === 'vessels' ||
                      sys.id === 'ear' ||
                      sys.id === 'arm_right' ||
                      sys.id === 'mouth_throat' ||
                      sys.id === 'skeleton'
                      : systemsVisible[sys.id];

          const resolvedUrl = modelSpec.systems[sys.id]?.url ?? null;
          if (!resolvedUrl) return null;

          return (
            <Suspense key={`${sys.id}-${resolvedUrl}`} fallback={null}>
              <ZSystemMeshLayer
                systemId={sys.id}
                url={resolvedUrl}
                visible={effectiveVisible}
                viewMode={effectiveViewMode}
                systemsVisible={effectiveSystemsVisible}
                internalFocus={internalFocus}
                skinOpacity={effectiveSkinOpacity}
                xrayAmount={internalFocus ? 0.15 : xrayAmount}
                wireframe={renderStyle === 'wireframe'}
                isolateOrgan={isolateOrgan}
                selectedOrganMesh={selectedOrganMesh}
                highlightMeshes={highlightMeshes}
                meshOverrides={meshOverrides}
                clinicalFocusActive={clinicalFocusActive}
                armPose={sys.id === 'arm_right' ? armPose : null}
                fingerPose={sys.id === 'arm_right' ? fingerPose : null}
                jawOpenRad={sys.id === 'mouth_throat' ? jawOpenRad : 0}
                pinchWorldPosRef={sys.id === 'arm_right' ? pinchWorldPosRef : undefined}
                arteriesVisible={arteriesVisible}
                veinsVisible={veinsVisible}
                heartFocusActive={heartFocusActive}
                activeLayerPreset={activeLayerPreset}
                forceFullBody={forceFullBody}
                focusMode={focusMode}
                morphUniforms={morphUniforms}
                onSelectMesh={(name, sId) => selectOrganMesh(name, sId)}
              />
            </Suspense>
          );
        })}
        {showFatLayer && modelSpec.systems.skin.url && (
          <Suspense fallback={null}>
            <AdiposeFatLayer
              visible={showFatLayer}
              skinUrl={modelSpec.systems.skin.url}
              morphUniforms={morphUniforms}
            />
          </Suspense>
        )}
        {!systemsVisible.vessels &&
          (systemsVisible.organs || internalFocus || heartFocusActive) &&
          activeLayerPreset !== 'respiratory' &&
          activeLayerPreset !== 'digestive' &&
          activeLayerPreset !== 'urinary' && (
            <Suspense fallback={null}>
              <HeartCoronaryOverlay
                visible={true}
                onSelectHeart={() => {
                  selectOrganMesh('Left ventricle', 'organs');
                  const [cx, cy, cz] = ORGANS_META.heart.world_center_yup;
                  useCameraStore.getState().flyTo([cx + 0.16, cy + 0.06, cz + 0.44], [cx, cy, cz]);
                }}
              />
            </Suspense>
          )}
        {children}
      </group>
    </Suspense>
  );
}

// Preload core lightweight systems
useGLTF.preload('/models/organs.glb');
useGLTF.preload('/models/skeleton.glb');
