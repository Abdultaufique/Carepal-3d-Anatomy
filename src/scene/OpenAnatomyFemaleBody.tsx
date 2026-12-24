import { useGLTF } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { resolveAnatomicalColor } from '../data/anatomyPalette';
import { isVerifiedInternalOrgan } from '../data/anatomyRegistry';
import type { BodyMorphOutput } from '../hooks/useBodyMorph';
import { useAppStore } from '../stores/useAppStore';
import {
  type BodyViewMode,
  type LayerPresetId,
  useExplorerStore,
  type ZSystemId,
} from '../stores/useExplorerStore';
import { extractSceneAnchors, useAnatomyAnchorStore } from '../utils/anatomyAnchors';
import {
  applyBodyMorphShader,
  createBodyMorphUniforms,
  stepBodyMorphUniforms,
} from '../utils/bodyMorphShader';
import { canon, getByCanon, restoreNames } from '../utils/meshNames';
import {
  type AnatomyFocusMode,
  classifyMeshForFocusMode,
  FOCUS_ROLE_STYLES,
} from '../utils/anatomyFocusMaterials';
import { enhanceMuscleTendonColors } from '../utils/muscleContourEnhancer';
import { getProceduralPbrMaps } from '../utils/proceduralPbrMaps';
import type { EvaluatedMeshOverride } from '../utils/treatmentEngine';

const FEMALE_GLB_URL = '/models/female/anatomy-female.glb';
const BONEHUB_FEMALE_SKELETON_URL = '/models/female/bonehub-skeleton.glb';

const RESPIRATORY_RX = /lung|bronch|trachea|larynx/i;
const DIGESTIVE_RX = /esophagus|stomach|small_intestine|colon|appendix|liver|gallbladder|pancreas|tongue|pharynx|salivary/i;
const URINARY_RX = /kidney|ureter|bladder/i;
const REPRODUCTIVE_RX = /uterus|ovary|fallopian|vagina|breast|mammary/i;

function mapGroupToSystemId(groupName: string): ZSystemId {
  if (groupName === 'skin') return 'skin';
  if (groupName === 'skeleton') return 'skeleton';
  if (groupName === 'muscles') return 'muscles';
  if (groupName === 'vessels') return 'vessels';
  if (groupName === 'nerves') return 'nervous';
  return 'organs';
}

export interface OpenAnatomyFemaleBodyProps {
  highlightMeshes?: string[];
  meshOverrides?: Record<string, EvaluatedMeshOverride>;
  hideSkinForArm?: boolean;
  internalFocus?: boolean;
  forceFullBody?: boolean;
  activityFocus?: boolean;
  focusMode?: AnatomyFocusMode;
  assemblyScale?: number;
  bodyMorph: BodyMorphOutput;
  nurseMode?: 'external' | 'internal' | 'muscles' | 'skeleton';
  children?: React.ReactNode;
}

export function OpenAnatomyFemaleBody({
  highlightMeshes = [],
  meshOverrides,
  hideSkinForArm = false,
  internalFocus = false,
  forceFullBody = false,
  activityFocus = false,
  focusMode = 'none',
  assemblyScale,
  bodyMorph,
  nurseMode,
  children,
}: OpenAnatomyFemaleBodyProps) {
  const gltf = useGLTF(FEMALE_GLB_URL, '/draco/', true);
  const bodyRootRef = useRef<THREE.Group>(null);
  const morphUniforms = useMemo(() => createBodyMorphUniforms(), []);
  const [hovered, setHovered] = useState<string | null>(null);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const heartPhaseRef = useRef(0);

  const {
    viewMode,
    systemsVisible,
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
  const { vitals, selectedVitalKey } = useAppStore();

  const resolvedScale = assemblyScale ?? bodyMorph.heightScale;

  const { clonedScene, meshSystemMap, baseScales } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    restoreNames(clone);
    const sysMap = new Map<THREE.Mesh, ZSystemId>();
    const scales = new Map<string, THREE.Vector3>();

    for (const rootChild of clone.children) {
      const groupSysId = mapGroupToSystemId(rootChild.name);
      rootChild.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        const sysId: ZSystemId =
          mesh.name === 'diaphragm' ? 'organs' : groupSysId;
        sysMap.set(mesh, sysId);
        scales.set(mesh.name, mesh.scale.clone());

        if (!mesh.geometry.attributes.normal) {
          mesh.geometry.computeVertexNormals();
        }

        if (sysId === 'muscles') {
          enhanceMuscleTendonColors(
            mesh.geometry,
            mesh.name,
            resolveAnatomicalColor(mesh.name, 'muscles')
          );
        }

        const hasColors = Boolean(mesh.geometry.attributes.color);

        if (sysId === 'skin') {
          const skinMicro = getProceduralPbrMaps('skin');
          mesh.castShadow = false;
          mesh.receiveShadow = false;
          mesh.renderOrder = 10;
          mesh.raycast = () => {};
          const mat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color('#DFB497'),
            normalMap: skinMicro.normalMap,
            normalScale: new THREE.Vector2(0.14, 0.14),
            roughnessMap: skinMicro.roughnessMap,
            roughness: 0.56,
            metalness: 0.0,
            sheen: 0.42,
            sheenRoughness: 0.55,
            sheenColor: new THREE.Color('#FAD2BD'),
            transparent: true,
            opacity: 1,
            depthWrite: true,
            side: THREE.FrontSide,
          });
          mat.userData.baseColor = mat.color.clone();
          applyBodyMorphShader(mat, morphUniforms, 'full', 0);
          mesh.material = mat;
        } else if (sysId === 'muscles') {
          const muscleMicro = getProceduralPbrMaps('muscle');
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          const mat = new THREE.MeshPhysicalMaterial({
            color: hasColors ? new THREE.Color('#ffffff') : resolveAnatomicalColor(mesh.name, 'muscles'),
            normalMap: muscleMicro.normalMap,
            normalScale: new THREE.Vector2(0.24, 0.24),
            roughnessMap: muscleMicro.roughnessMap,
            roughness: 0.42,
            metalness: 0.02,
            clearcoat: 0.16,
            clearcoatRoughness: 0.42,
            sheen: 0.25,
            sheenRoughness: 0.52,
            sheenColor: new THREE.Color('#f4b6b0'),
            vertexColors: hasColors,
            transparent: false,
            opacity: 1,
          });
          mat.userData.baseColor = mat.color.clone();
          applyBodyMorphShader(mat, morphUniforms, 'full', 0);
          mesh.material = mat;
        } else if (sysId === 'skeleton') {
          const boneMicro = getProceduralPbrMaps('bone');
          mesh.castShadow = false;
          mesh.receiveShadow = true;
          const mat = new THREE.MeshStandardMaterial({
            color: /teeth/i.test(mesh.name)
              ? new THREE.Color('#F5F2EA')
              : new THREE.Color('#DDD4C1'),
            normalMap: boneMicro.normalMap,
            normalScale: new THREE.Vector2(0.16, 0.16),
            roughnessMap: boneMicro.roughnessMap,
            roughness: 0.58,
            metalness: 0.02,
            transparent: false,
            opacity: 1,
          });
          mat.userData.baseColor = mat.color.clone();
          mesh.material = mat;
        } else if (sysId === 'vessels') {
          mesh.castShadow = false;
          mesh.receiveShadow = true;
          const isVein = /vein|vena_cava/i.test(mesh.name);
          const isPulm = /pulmonary/i.test(mesh.name);
          const mat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(isPulm ? '#8B3A62' : isVein ? '#2D58A8' : '#B8292F'),
            roughness: 0.35,
            metalness: 0.02,
            clearcoat: 0.35,
            clearcoatRoughness: 0.25,
            transparent: true,
            opacity: 1,
          });
          mat.userData.baseColor = mat.color.clone();
          applyBodyMorphShader(mat, morphUniforms, 'visceral', 0);
          mesh.material = mat;
        } else if (sysId === 'nervous') {
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          const mat = new THREE.MeshStandardMaterial({
            color: new THREE.Color('#D8B24C'),
            roughness: 0.44,
            metalness: 0.02,
            transparent: true,
            opacity: 1,
          });
          mat.userData.baseColor = mat.color.clone();
          applyBodyMorphShader(mat, morphUniforms, 'visceral', 0);
          mesh.material = mat;
        } else {
          // organs (plus subtle diaphragm boundary) — Male PBR parity
          const organMicro = getProceduralPbrMaps('organ');
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          const isDiaphragm = mesh.name === 'diaphragm';
          const mat = new THREE.MeshPhysicalMaterial({
            color: isDiaphragm
              ? new THREE.Color('#B85D58')
              : resolveAnatomicalColor(mesh.name, 'organs'),
            normalMap: organMicro.normalMap,
            normalScale: new THREE.Vector2(0.16, 0.16),
            roughness: isDiaphragm ? 0.52 : 0.32,
            metalness: 0.02,
            clearcoat: isDiaphragm ? 0.06 : 0.42,
            clearcoatRoughness: isDiaphragm ? 0.42 : 0.24,
            sheen: isDiaphragm ? 0 : 0.22,
            sheenRoughness: 0.5,
            sheenColor: new THREE.Color('#ffe4e6'),
            transparent: isDiaphragm,
            opacity: isDiaphragm ? 0.16 : 1,
            depthWrite: !isDiaphragm,
          });
          mat.userData.baseColor = mat.color.clone();
          applyBodyMorphShader(mat, morphUniforms, 'visceral', 0);
          mesh.material = mat;
        }
      });
    }

    return { clonedScene: clone, meshSystemMap: sysMap, baseScales: scales };
  }, [gltf.scene, morphUniforms]);

  useEffect(() => {
    const extracted = extractSceneAnchors(clonedScene, 8);
    useAnatomyAnchorStore.getState().registerAnchors(extracted, 'organs');
  }, [clonedScene]);

  const nurseSystemsOverride = useMemo<Partial<Record<ZSystemId, boolean>> | null>(
    () =>
      nurseMode
        ? nurseMode === 'external'
          ? { skin: true, organs: false, skeleton: false, muscles: false, vessels: false, nervous: false }
          : nurseMode === 'internal'
            ? { skin: true, organs: true, skeleton: true, muscles: false, vessels: true, nervous: false }
            : nurseMode === 'muscles'
              ? { skin: false, organs: false, skeleton: false, muscles: true, vessels: false, nervous: false }
              : { skin: false, organs: false, skeleton: true, muscles: false, vessels: false, nervous: false }
        : null,
    [nurseMode]
  );

  const effectiveSkinOpacity =
    nurseMode === 'external' ? 1.0 : nurseMode === 'internal' ? 0.09 : skinOpacity;
  const effectiveViewMode: BodyViewMode =
    nurseMode === 'muscles' ? 'muscles' : nurseMode === 'skeleton' ? 'skeleton' : viewMode;
  const heartFocusActive = selectedVitalKey === 'heartRate';
  const useBoneHubStandalone =
    effectiveViewMode === 'skeleton' &&
    !forceFullBody &&
    !internalFocus &&
    !activityFocus &&
    !heartFocusActive &&
    (nurseMode === 'skeleton' ||
      (!nurseMode && !systemsVisible.skin && !systemsVisible.organs && !systemsVisible.muscles));

  // Apply visibility, X-ray, wireframe, isolate-organ, and pickability
  useEffect(() => {
    const wireframe = renderStyle === 'wireframe';
    const tempAbnormal = vitals.bodyTemp <= 35.8 || vitals.bodyTemp >= 37.5;

    for (const [mesh, sysId] of meshSystemMap.entries()) {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (useBoneHubStandalone) {
        mesh.visible = false;
        mesh.raycast = () => {};
        continue;
      }
      const isIsolatedOut = Boolean(isolateOrgan && canon(isolateOrgan) !== canon(mesh.name));

      let sysOn = nurseSystemsOverride
        ? Boolean(nurseSystemsOverride[sysId])
        : heartFocusActive
          ? sysId === 'organs'
          : sysId === 'skin' && hideSkinForArm
            ? false
            : sysId === 'skin' && tempAbnormal && !internalFocus
              ? true
              : forceFullBody
                ? sysId === 'organs' || sysId === 'skeleton' || sysId === 'vessels'
                : activityFocus
                  ? sysId === 'muscles' || sysId === 'skeleton'
                  : internalFocus
                    ? sysId === 'organs' || sysId === 'vessels' || sysId === 'skeleton'
                    : systemsVisible[sysId];

      if (sysOn && sysId === 'vessels') {
        const isVein = /vein|vena_cava/i.test(mesh.name);
        if (isVein && !veinsVisible) sysOn = false;
        if (!isVein && !arteriesVisible) sysOn = false;
      }

      if (sysOn && sysId === 'organs' && !heartFocusActive && !internalFocus && !forceFullBody) {
        const preset: LayerPresetId = activeLayerPreset;
        if (preset === 'respiratory' && !RESPIRATORY_RX.test(mesh.name)) sysOn = false;
        else if (preset === 'digestive' && !DIGESTIVE_RX.test(mesh.name)) sysOn = false;
        else if (preset === 'urinary' && !URINARY_RX.test(mesh.name)) sysOn = false;
        else if (preset === 'reproductive' && !REPRODUCTIVE_RX.test(mesh.name)) sysOn = false;
        else if (
          preset !== 'reproductive' &&
          (mesh.name === 'breast_l' || mesh.name === 'breast_r')
        ) {
          sysOn = false;
        }
      }

      const focusRole = classifyMeshForFocusMode(mesh.name, sysId, focusMode, 'female');
      const focusStyle = focusRole ? FOCUS_ROLE_STYLES[focusRole] : null;

      const partVisible =
        sysOn &&
        (!isIsolatedOut || xrayAmount > 0.1) &&
        (focusStyle ? focusStyle.visible : true);
      mesh.visible = partVisible;

      const isPickable =
        partVisible &&
        sysId !== 'skin' &&
        (effectiveViewMode === 'internal'
          ? sysId === 'organs' && isVerifiedInternalOrgan(mesh.name)
          : effectiveViewMode === 'muscles'
            ? sysId === 'muscles'
            : effectiveViewMode === 'skeleton'
              ? sysId === 'skeleton'
              : true);
      mesh.raycast = isPickable ? THREE.Mesh.prototype.raycast : () => {};

      if (mat) {
        mat.wireframe = wireframe;
        if (focusStyle) {
          mat.transparent = focusStyle.transparent;
          mat.depthWrite = focusStyle.depthWrite;
          mat.opacity = focusStyle.opacity;
          if (sysId === 'skin') {
            const targetBase = new THREE.Color('#DFB497');
            mat.userData.baseColor = targetBase;
            mat.color.copy(targetBase);
          }
        } else if (sysId === 'skin') {
          const isOpaque = effectiveSkinOpacity >= 0.95;
          mat.transparent = !isOpaque;
          mat.depthWrite = isOpaque;
          mat.opacity = isOpaque
            ? 1
            : effectiveViewMode === 'internal'
              ? Math.min(effectiveSkinOpacity, 0.16)
              : effectiveSkinOpacity;
          const targetBase = new THREE.Color('#DFB497');
          mat.userData.baseColor = targetBase;
          mat.color.copy(targetBase);
        } else if (isIsolatedOut) {
          mat.transparent = true;
          mat.opacity = Math.max(0.06, xrayAmount * 0.25);
          mat.depthWrite = false;
        } else if (xrayAmount > 0.01) {
          mat.transparent = true;
          mat.opacity = 1 - xrayAmount * 0.65;
          mat.depthWrite = true;
        } else if (mesh.name === 'diaphragm') {
          mat.transparent = true;
          mat.opacity = effectiveViewMode === 'muscles' ? 0.72 : 0.16;
          mat.depthWrite = false;
        } else if (mesh.name === 'larynx' && activeLayerPreset !== 'respiratory') {
          mat.transparent = true;
          mat.opacity = 0.12;
          mat.depthWrite = false;
        } else {
          mat.transparent = false;
          mat.opacity = 1;
          mat.depthWrite = true;
        }
        mat.needsUpdate = true;
      }
    }
  }, [
    meshSystemMap,
    nurseSystemsOverride,
    heartFocusActive,
    hideSkinForArm,
    internalFocus,
    forceFullBody,
    activityFocus,
    systemsVisible,
    veinsVisible,
    arteriesVisible,
    activeLayerPreset,
    isolateOrgan,
    xrayAmount,
    renderStyle,
    effectiveViewMode,
    effectiveSkinOpacity,
    vitals.bodyTemp,
    useBoneHubStandalone,
    focusMode,
  ]);

  // Real-time morph uniforms, heartbeat, breathing, and highlight/override lerping
  useFrame(({ clock }, delta) => {
    stepBodyMorphUniforms(
      morphUniforms,
      bodyRootRef.current,
      resolvedScale,
      bodyMorph.adiposity,
      bodyMorph.regionAmp,
      delta
    );

    const expState = useExplorerStore.getState();
    const appState = useAppStore.getState();
    const liveVitals = appState.vitals;
    const t = clock.getElapsedTime();
    const lerpAlpha = 1 - Math.exp(-delta * 6);

    const bpm = Math.max(35, Math.min(190, liveVitals.heartRate || 72));
    heartPhaseRef.current = (heartPhaseRef.current + delta * (bpm / 60)) % 1;
    const u = heartPhaseRef.current;
    const systole = u < 0.32 ? Math.sin((u / 0.32) * Math.PI) : 0;

    const rr = Math.max(6, Math.min(45, appState.respiratoryRate || 16));
    const breathWave = 0.5 - 0.5 * Math.cos((t * rr * Math.PI * 2) / 60);

    for (const [mesh, sysId] of meshSystemMap.entries()) {
      if (!mesh.visible) continue;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat) continue;

      const baseScale = baseScales.get(mesh.name);
      if (baseScale) {
        if (mesh.name === 'heart' && (expState.heartbeatOn || focusMode === 'HEART_RATE_FOCUS')) {
          mesh.scale.copy(baseScale).multiplyScalar(1 - 0.048 * systole);
        } else if ((mesh.name === 'lung_l' || mesh.name === 'lung_r') && expState.breathingOn) {
          const amp = 0.025 + Math.min(0.03, (rr - 12) * 0.0012);
          mesh.scale.copy(baseScale).multiplyScalar(1 + amp * breathWave);
        } else {
          mesh.scale.copy(baseScale);
        }
      }

      const isSelected = selectedOrganMesh && canon(selectedOrganMesh) === canon(mesh.name);
      const isHovered = hovered && canon(hovered) === canon(mesh.name);
      const isHighlighted = highlightMeshes.some((h) => canon(h) === canon(mesh.name));
      const override = getByCanon(meshOverrides, mesh.name);

      if (isSelected || isHovered) {
        mat.emissive.lerp(new THREE.Color('#38BDF8'), lerpAlpha);
        mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, isSelected ? 0.9 : 0.45, lerpAlpha);
      } else if (override?.emissive) {
        mat.emissive.lerp(new THREE.Color(override.emissive), lerpAlpha);
        mat.emissiveIntensity = THREE.MathUtils.lerp(
          mat.emissiveIntensity,
          override.emissiveIntensity ?? 0.85,
          lerpAlpha
        );
      } else if (isHighlighted) {
        mat.emissive.lerp(new THREE.Color('#1E88FF'), lerpAlpha);
        mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, 0.55, lerpAlpha);
      } else {
        mat.emissive.lerp(new THREE.Color('#000000'), lerpAlpha);
        mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, 0, lerpAlpha);
      }

      if (sysId === 'skin') {
        const temp = liveVitals.bodyTemp;
        if (temp <= 35.8) mat.color.lerp(new THREE.Color('#60A5FA'), lerpAlpha);
        else if (temp >= 37.5) mat.color.lerp(new THREE.Color('#F97316'), lerpAlpha);
        else if (mat.userData.baseColor) mat.color.lerp(mat.userData.baseColor, lerpAlpha);
      } else if (override?.color) {
        mat.color.lerp(new THREE.Color(override.color), lerpAlpha);
      } else if (mat.userData.baseColor) {
        mat.color.lerp(mat.userData.baseColor, lerpAlpha);
      }
    }
  });

  const showFatLayer =
    fatLayerVisible &&
    bodyMorph.adiposity > 0.05 &&
    (effectiveViewMode === 'internal' || effectiveViewMode === 'muscles') &&
    nurseMode !== 'external' &&
    nurseMode !== 'skeleton' &&
    !heartFocusActive &&
    !isolateOrgan &&
    !hideSkinForArm;

  const fatClone = useMemo(() => {
    const skinRoot = gltf.scene.children.find((c) => c.name === 'skin');
    if (!skinRoot) return null;
    const c = skinRoot.clone(true);
    restoreNames(c);
    c.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = false;
      m.receiveShadow = false;
      m.renderOrder = 8;
      m.raycast = () => {};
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
      m.material = mat;
    });
    return c;
  }, [gltf.scene, morphUniforms]);

  return (
    <group ref={bodyRootRef} scale={resolvedScale}>
      <primitive
        object={clonedScene}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          const m = e.object as THREE.Mesh;
          if (m?.isMesh) setHovered(m.name);
        }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          setHovered(null);
        }}
        onPointerDown={(e: ThreeEvent<PointerEvent>) => {
          pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          const down = pointerDownPosRef.current;
          if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
          const m = e.object as THREE.Mesh;
          if (m?.isMesh) {
            const sysId = meshSystemMap.get(m) ?? 'organs';
            selectOrganMesh(m.name, sysId);
          }
        }}
      />
      {showFatLayer && fatClone && <primitive object={fatClone} />}
      {useBoneHubStandalone && (
        <BoneHubFemaleSkeleton
          nurseSystemsOverride={nurseSystemsOverride}
          heartFocusActive={heartFocusActive}
          forceFullBody={forceFullBody}
          activityFocus={activityFocus}
          internalFocus={internalFocus}
          systemsVisibleSkeleton={systemsVisible.skeleton}
          effectiveViewMode={effectiveViewMode}
          isolateOrgan={isolateOrgan}
          xrayAmount={xrayAmount}
          wireframe={renderStyle === 'wireframe'}
          selectedOrganMesh={selectedOrganMesh}
          hovered={hovered}
          setHovered={setHovered}
          highlightMeshes={highlightMeshes}
          meshOverrides={meshOverrides}
          selectOrganMesh={selectOrganMesh}
        />
      )}
      {import.meta.env.DEV &&
        typeof window !== 'undefined' &&
        window.location.search.includes('diag=1') && (
          <FemaleLandmarkDiagnostics standaloneBoneHub={useBoneHubStandalone} />
        )}
      {children}
    </group>
  );
}

interface BoneHubFemaleSkeletonProps {
  nurseSystemsOverride: Partial<Record<ZSystemId, boolean>> | null;
  heartFocusActive: boolean;
  forceFullBody: boolean;
  activityFocus: boolean;
  internalFocus: boolean;
  systemsVisibleSkeleton: boolean;
  effectiveViewMode: BodyViewMode;
  isolateOrgan: string | null;
  xrayAmount: number;
  wireframe: boolean;
  selectedOrganMesh: string | null;
  hovered: string | null;
  setHovered: (name: string | null) => void;
  highlightMeshes: string[];
  meshOverrides?: Record<string, EvaluatedMeshOverride>;
  selectOrganMesh: (name: string, sysId: ZSystemId) => void;
}

function BoneHubFemaleSkeleton({
  nurseSystemsOverride,
  heartFocusActive,
  forceFullBody,
  activityFocus,
  internalFocus,
  systemsVisibleSkeleton,
  effectiveViewMode,
  isolateOrgan,
  xrayAmount,
  wireframe,
  selectedOrganMesh,
  hovered,
  setHovered,
  highlightMeshes,
  meshOverrides,
  selectOrganMesh,
}: BoneHubFemaleSkeletonProps) {
  const gltf = useGLTF(BONEHUB_FEMALE_SKELETON_URL, '/draco/', true);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const skeletonGroupRef = useRef<THREE.Group>(null);

  const clonedSkeleton = useMemo(() => {
    const clone = gltf.scene.clone(true);
    restoreNames(clone);
    const boneMicro = getProceduralPbrMaps('bone');

    clone.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      if (!mesh.geometry.attributes.normal) {
        mesh.geometry.computeVertexNormals();
      }
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#E3DAC9'),
        normalMap: boneMicro.normalMap,
        normalScale: new THREE.Vector2(0.16, 0.16),
        roughnessMap: boneMicro.roughnessMap,
        roughness: 0.56,
        metalness: 0.02,
        transparent: false,
        opacity: 1,
      });
      mat.userData.baseColor = mat.color.clone();
      mesh.material = mat;
    });

    return clone;
  }, [gltf.scene]);

  useEffect(() => {
    const root = skeletonGroupRef.current;
    if (!root) return;
    const sysOn = nurseSystemsOverride
      ? Boolean(nurseSystemsOverride.skeleton)
      : heartFocusActive
        ? false
        : forceFullBody || activityFocus || internalFocus
          ? true
          : systemsVisibleSkeleton;

    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      const isIsolatedOut = Boolean(isolateOrgan && canon(isolateOrgan) !== canon(mesh.name));
      const partVisible = sysOn && (!isIsolatedOut || xrayAmount > 0.1);
      mesh.visible = partVisible;

      const isPickable =
        partVisible &&
        effectiveViewMode !== 'internal' &&
        effectiveViewMode !== 'muscles';
      mesh.raycast = isPickable ? THREE.Mesh.prototype.raycast : () => {};

      if (mat) {
        mat.wireframe = wireframe;
        if (isIsolatedOut) {
          mat.transparent = true;
          mat.opacity = Math.max(0.06, xrayAmount * 0.25);
          mat.depthWrite = false;
        } else if (xrayAmount > 0.01) {
          mat.transparent = true;
          mat.opacity = 1 - xrayAmount * 0.65;
          mat.depthWrite = true;
        } else {
          mat.transparent = false;
          mat.opacity = 1;
          mat.depthWrite = true;
        }
        mat.needsUpdate = true;
      }
    });
  }, [
    clonedSkeleton,
    nurseSystemsOverride,
    heartFocusActive,
    forceFullBody,
    activityFocus,
    internalFocus,
    systemsVisibleSkeleton,
    effectiveViewMode,
    isolateOrgan,
    xrayAmount,
    wireframe,
  ]);

  useFrame((_, dt) => {
    const root = skeletonGroupRef.current;
    if (!root) return;
    const lerpAlpha = Math.min(1, dt * 8);
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.visible) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat) return;

      const isSelected = Boolean(selectedOrganMesh && canon(selectedOrganMesh) === canon(mesh.name));
      const isHovered = Boolean(hovered && canon(hovered) === canon(mesh.name));
      const isHighlighted = highlightMeshes.some((h) => canon(h) === canon(mesh.name));
      const override = getByCanon(meshOverrides, mesh.name);

      if (isSelected || isHovered) {
        mat.emissive.lerp(new THREE.Color('#38BDF8'), lerpAlpha);
        mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, isSelected ? 0.9 : 0.45, lerpAlpha);
      } else if (override?.emissive) {
        mat.emissive.lerp(new THREE.Color(override.emissive), lerpAlpha);
        mat.emissiveIntensity = THREE.MathUtils.lerp(
          mat.emissiveIntensity,
          override.emissiveIntensity ?? 0.85,
          lerpAlpha
        );
      } else if (isHighlighted) {
        mat.emissive.lerp(new THREE.Color('#1E88FF'), lerpAlpha);
        mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, 0.55, lerpAlpha);
      } else {
        mat.emissive.lerp(new THREE.Color('#000000'), lerpAlpha);
        mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, 0, lerpAlpha);
      }

      if (override?.color) {
        mat.color.lerp(new THREE.Color(override.color), lerpAlpha);
      } else if (mat.userData.baseColor) {
        mat.color.lerp(mat.userData.baseColor, lerpAlpha);
      }
    });
  });

  return (
    <group ref={skeletonGroupRef}>
      <primitive
        object={clonedSkeleton}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          const m = e.object as THREE.Mesh;
          if (m?.isMesh) setHovered(m.name);
        }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          setHovered(null);
        }}
        onPointerDown={(e: ThreeEvent<PointerEvent>) => {
          pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          const down = pointerDownPosRef.current;
          if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
          const m = e.object as THREE.Mesh;
          if (m?.isMesh) {
            selectOrganMesh(m.name, 'skeleton');
          }
        }}
      />
    </group>
  );
}

/** Dev-only anatomical landmark spheres (?diag=1) for registration verification. */
function FemaleLandmarkDiagnostics({ standaloneBoneHub }: { standaloneBoneHub: boolean }) {
  const markers: { label: string; pos: [number, number, number]; color: string }[] = standaloneBoneHub
    ? [
        { label: 'Skull', pos: [0.002, 1.642, -0.005], color: '#38BDF8' },
        { label: 'Shoulder.l', pos: [0.143, 1.454, -0.008], color: '#F59E0B' },
        { label: 'Shoulder.r', pos: [-0.132, 1.447, -0.013], color: '#F59E0B' },
        { label: 'Hip.l', pos: [0.078, 0.922, -0.03], color: '#EC4899' },
        { label: 'Hip.r', pos: [-0.071, 0.922, -0.032], color: '#EC4899' },
        { label: 'Knee.l', pos: [0.087, 0.516, 0.022], color: '#10B981' },
        { label: 'Knee.r', pos: [-0.088, 0.512, 0.009], color: '#10B981' },
        { label: 'Ankle.l', pos: [0.042, 0.144, -0.042], color: '#A855F7' },
        { label: 'Ankle.r', pos: [-0.037, 0.135, -0.055], color: '#A855F7' },
      ]
    : [
        { label: 'Skull', pos: [-0.001, 1.538, -0.007], color: '#38BDF8' },
        { label: 'Shoulder.l', pos: [0.171, 1.18, -0.031], color: '#F59E0B' },
        { label: 'Shoulder.r', pos: [-0.165, 1.179, -0.032], color: '#F59E0B' },
        { label: 'Hip.l', pos: [0.105, 0.85, -0.025], color: '#EC4899' },
        { label: 'Hip.r', pos: [-0.106, 0.85, -0.025], color: '#EC4899' },
        { label: 'Knee.l', pos: [0.109, 0.482, 0.029], color: '#10B981' },
        { label: 'Knee.r', pos: [-0.109, 0.482, 0.028], color: '#10B981' },
        { label: 'Ankle.l', pos: [0.138, 0.06, 0.02], color: '#A855F7' },
        { label: 'Ankle.r', pos: [-0.136, 0.06, 0.02], color: '#A855F7' },
      ];

  return (
    <group name="dev-female-landmark-diagnostics">
      {markers.map((m) => (
        <mesh key={m.label} position={m.pos}>
          <sphereGeometry args={[0.018, 12, 12]} />
          <meshBasicMaterial color={m.color} depthTest={false} />
        </mesh>
      ))}
    </group>
  );
}
