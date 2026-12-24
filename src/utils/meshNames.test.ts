import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import organsMeta from '../../public/models/organs/organs_meta.json';
import systemsJson from '../../public/models/systems.json';
import { resolveAnatomicalColor } from '../data/anatomyPalette';
import { classifyAnatomicalStructure, isVerifiedInternalOrgan } from '../data/anatomyRegistry';
import { EFFECTS_MAP } from '../data/effectsMap';
import { classifyMuscleRegion, getMuscleRegistrySummary, isConnectiveTissueMesh } from '../data/muscleRegistry';
import { findOrganGroupByMesh, ORGAN_GROUPS } from '../data/organGroups';
import { TREATMENT_SCRIPTS } from '../data/treatments';
import { FEATURED_Z_ORGANS, LAYER_PRESETS, useExplorerStore } from '../stores/useExplorerStore';
import {
  buildCanonSet,
  canon,
  computeUnionPivot,
  ensureBaselineTransforms,
  hasMesh,
  recenterPivots,
  restoreBaselineTransforms,
  restoreNames,
} from './meshNames';

describe('meshNames: GLTFLoader sanitize & restoreNames', () => {
  it('restores original Z-Anatomy name from userData.name after GLTFLoader sanitization', () => {
    const group = new THREE.Group();
    const kidney = new THREE.Mesh();
    kidney.name = THREE.PropertyBinding.sanitizeNodeName('Kidney.r'); // 'Kidneyr'
    kidney.userData.name = 'Kidney.r';
    const ventricle = new THREE.Mesh();
    ventricle.name = THREE.PropertyBinding.sanitizeNodeName('Left ventricle'); // 'Left_ventricle'
    ventricle.userData.name = 'Left ventricle';
    group.add(kidney, ventricle);

    expect(kidney.name).toBe('Kidneyr');
    expect(ventricle.name).toBe('Left_ventricle');

    restoreNames(group);

    expect(kidney.name).toBe('Kidney.r');
    expect(ventricle.name).toBe('Left ventricle');
    expect(canon('Kidney.r')).toBe(canon('Kidneyr'));
    expect(canon('Left ventricle')).toBe(canon('Left_ventricle'));
  });

  it('verifies every referenced mesh name across treatments, effectsMap, explorer, and organs_meta survives GLTFLoader sanitization', () => {
    const rawNames = Object.values(systemsJson).flat();
    const sanitizedCanonSet = new Set(
      rawNames.map((n) => canon(THREE.PropertyBinding.sanitizeNodeName(n)))
    );

    const referenced = new Set<string>();
    for (const spec of Object.values(EFFECTS_MAP)) {
      if (spec) spec.organMeshNames.forEach((m) => referenced.add(m));
    }
    for (const feat of FEATURED_Z_ORGANS) {
      referenced.add(feat.meshName);
    }
    for (const script of TREATMENT_SCRIPTS) {
      for (const shot of script.shots) {
        for (const eff of shot.effects ?? []) {
          eff.meshes.forEach((m) => referenced.add(m));
        }
      }
      for (const p of script.precautions) {
        for (const eff of p.shot.effects ?? []) {
          eff.meshes.forEach((m) => referenced.add(m));
        }
      }
    }

    const missing: string[] = [];
    for (const name of referenced) {
      if (!hasMesh(sanitizedCanonSet, name)) {
        missing.push(name);
      }
    }
    expect(missing).toEqual([]);

    // Also verify organs_meta.json parts survive sanitization (parathyroids live in organ_thyroid.glb)
    for (const entry of Object.values(organsMeta)) {
      for (const part of entry.parts) {
        expect(canon(THREE.PropertyBinding.sanitizeNodeName(part))).toBe(canon(part));
      }
    }
  });

  it('recenterPivots preserves world bbox within 1e-6 and heart union pulse s=1.04 moves center < 5mm', () => {
    const group = new THREE.Group();
    const lv = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.06));
    lv.name = 'Left ventricle';
    lv.geometry.translate(0.03, 1.28, 0.02);
    const rv = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.06));
    rv.name = 'Right ventricle';
    rv.geometry.translate(-0.02, 1.29, 0.03);
    group.add(lv, rv);

    const beforeLv = new THREE.Box3().setFromObject(lv);
    recenterPivots(group);
    const afterLv = new THREE.Box3().setFromObject(lv);

    expect(afterLv.min.distanceTo(beforeLv.min)).toBeLessThan(1e-6);
    expect(afterLv.max.distanceTo(beforeLv.max)).toBeLessThan(1e-6);

    const heartSet = buildCanonSet(['Left ventricle', 'Right ventricle']);
    const H = computeUnionPivot(group, heartSet)!;
    const beforeUnion = new THREE.Box3().setFromObject(group).getCenter(new THREE.Vector3());

    const s = 1.04;
    for (const m of [lv, rv]) {
      const basePos = m.userData.basePos as THREE.Vector3;
      const baseScale = m.userData.baseScale as THREE.Vector3;
      m.position.copy(H).addScaledVector(basePos.clone().sub(H), s);
      m.scale.copy(baseScale).multiplyScalar(s);
    }
    group.updateMatrixWorld(true);
    const afterUnion = new THREE.Box3().setFromObject(group).getCenter(new THREE.Vector3());
    expect(afterUnion.distanceTo(beforeUnion)).toBeLessThan(0.005);
  });

  it('registers and restores exact baseline transforms for heart and lung meshes', () => {
    const group = new THREE.Group();
    const heart = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05));
    heart.name = 'Left ventricle';
    heart.position.set(0.02, 1.32, 0.04);
    const lung = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.08));
    lung.name = 'Superior lobe of right lung';
    lung.position.set(-0.08, 1.36, 0.01);
    group.add(heart, lung);

    ensureBaselineTransforms(group);
    expect(heart.userData.basePos).toBeInstanceOf(THREE.Vector3);
    expect(heart.userData.baseRot).toBeInstanceOf(THREE.Euler);
    expect(heart.userData.baseScale).toBeInstanceOf(THREE.Vector3);
    expect(lung.userData.basePos).toBeInstanceOf(THREE.Vector3);

    // Simulate animation displacement
    heart.position.set(0.1, 1.5, 0.2);
    heart.scale.setScalar(0.95);
    lung.scale.setScalar(1.03);

    // Restore exact original transforms
    restoreBaselineTransforms(group);
    expect(heart.position.x).toBeCloseTo(0.02, 6);
    expect(heart.position.y).toBeCloseTo(1.32, 6);
    expect(heart.scale.x).toBeCloseTo(1, 6);
    expect(lung.scale.x).toBeCloseTo(1, 6);
  });

  it('layer presets toggle exact systems and Full Body restores them without duplicate rigs', () => {
    const store = useExplorerStore.getState();
    // Default has no duplicate arm_right, mouth_throat, or ear
    expect(store.systemsVisible.arm_right).toBe(false);
    expect(store.systemsVisible.mouth_throat).toBe(false);
    expect(store.systemsVisible.ear).toBe(false);

    store.setLayerPreset('muscles');
    expect(useExplorerStore.getState().systemsVisible.muscles).toBe(true);
    expect(useExplorerStore.getState().systemsVisible.organs).toBe(false);
    expect(useExplorerStore.getState().systemsVisible.skeleton).toBe(false);

    store.setLayerPreset('internal_organs');
    expect(useExplorerStore.getState().systemsVisible.organs).toBe(true);
    expect(useExplorerStore.getState().systemsVisible.vessels).toBe(false);

    store.setLayerPreset('arteries');
    expect(useExplorerStore.getState().systemsVisible.vessels).toBe(true);
    expect(useExplorerStore.getState().arteriesVisible).toBe(true);
    expect(useExplorerStore.getState().veinsVisible).toBe(false);

    store.setLayerPreset('veins');
    expect(useExplorerStore.getState().systemsVisible.vessels).toBe(true);
    expect(useExplorerStore.getState().arteriesVisible).toBe(false);
    expect(useExplorerStore.getState().veinsVisible).toBe(true);

    store.setLayerPreset('external');
    expect(useExplorerStore.getState().systemsVisible.skin).toBe(true);
    expect(useExplorerStore.getState().skinOpacity).toBeGreaterThan(0.8);

    store.setLayerPreset('full');
    expect(useExplorerStore.getState().systemsVisible).toEqual(LAYER_PRESETS.full.systems);
    expect(useExplorerStore.getState().arteriesVisible).toBe(true);
    expect(useExplorerStore.getState().veinsVisible).toBe(true);
  });

  it('verifies all ORGAN_GROUPS mesh names exist in systems.json and resolve by mesh name', () => {
    const organsSet = buildCanonSet(systemsJson.organs);
    for (const grp of ORGAN_GROUPS) {
      expect(grp.meshNames.length + (grp.femaleMeshNames?.length ?? 0)).toBeGreaterThan(0);
      for (const m of grp.meshNames) {
        expect(hasMesh(organsSet, m)).toBe(true);
      }
      const first = grp.meshNames[0] ?? grp.femaleMeshNames?.[0] ?? '';
      expect(findOrganGroupByMesh(first)?.id).toBe(grp.id);
    }
  });

  it('classifies Linea alba as Connective Tissue and verifies bilateral muscle coverage + distinct palette', () => {
    expect(isConnectiveTissueMesh('Linea alba')).toBe(true);
    expect(classifyMuscleRegion('Linea alba')).toBe('Connective Tissue');
    expect(classifyMuscleRegion('Pectoralis major')).toBe('Chest & Abdomen');

    const summary = getMuscleRegistrySummary();
    expect(summary.actualMuscles).toBeGreaterThan(400);
    expect(summary.leftCount).toBeGreaterThan(150);
    expect(summary.rightCount).toBeGreaterThan(150);
    expect(summary.byRegion['Chest & Abdomen']).toBeGreaterThan(0);
    expect(summary.byRegion['Thigh & Leg']).toBeGreaterThan(0);

    const heartCol = resolveAnatomicalColor('Left ventricle', 'organs').getHexString();
    const lungCol = resolveAnatomicalColor('Superior lobe of right lung', 'organs').getHexString();
    const liverCol = resolveAnatomicalColor('Liver', 'organs').getHexString();
    const pancreasCol = resolveAnatomicalColor('Pancreas', 'organs').getHexString();
    const arteryCol = resolveAnatomicalColor('Ascending aorta', 'vessels').getHexString();
    const veinCol = resolveAnatomicalColor('Inferior vena cava', 'vessels').getHexString();
    const connectiveCol = resolveAnatomicalColor('Linea alba', 'muscles').getHexString();
    const muscleCol = resolveAnatomicalColor('Biceps brachii.l', 'muscles').getHexString();

    expect(new Set([heartCol, lungCol, liverCol, pancreasCol]).size).toBe(4);
    expect(arteryCol).not.toBe(veinCol);
    expect(connectiveCol).not.toBe(muscleCol);
  });

  it('rejects muscles, connective tissue, bones, and vessels from internal organ whitelist', () => {
    expect(isVerifiedInternalOrgan('External abdominal oblique muscle.l')).toBe(false);
    expect(isVerifiedInternalOrgan('Linea alba')).toBe(false);
    expect(isVerifiedInternalOrgan('Ascending aorta')).toBe(false);
    expect(isVerifiedInternalOrgan('Femur.r')).toBe(false);

    expect(isVerifiedInternalOrgan('Left ventricle')).toBe(true);
    expect(isVerifiedInternalOrgan('Superior lobe of right lung')).toBe(true);
    expect(isVerifiedInternalOrgan('Superior lobe of left lung')).toBe(true);
    expect(isVerifiedInternalOrgan('Liver')).toBe(true);
    expect(isVerifiedInternalOrgan('Stomach')).toBe(true);
    expect(isVerifiedInternalOrgan('Kidney.r')).toBe(true);
    expect(isVerifiedInternalOrgan('Kidney.l')).toBe(true);
    expect(isVerifiedInternalOrgan('Pancreas')).toBe(true);
    expect(isVerifiedInternalOrgan('Urinary bladder')).toBe(true);

    expect(classifyAnatomicalStructure('External abdominal oblique muscle.l', 'muscles')).toBe('muscle');
    expect(classifyAnatomicalStructure('Linea alba', 'muscles')).toBe('connective');
    expect(classifyAnatomicalStructure('Liver', 'organs')).toBe('organ');
  });

  it('synchronizes toggleSystem and 3-way viewMode presets across muscles, internal, skeleton, vessels, nervous, and skin', () => {
    const store = useExplorerStore.getState();
    store.resetExplorer();

    expect(useExplorerStore.getState().viewMode).toBe('internal');
    expect(useExplorerStore.getState().systemsVisible.muscles).toBe(false);

    // Toggle Muscles ON while staying in Internal mode
    store.toggleSystem('muscles');
    expect(useExplorerStore.getState().systemsVisible.muscles).toBe(true);
    expect(useExplorerStore.getState().systemsMounted.muscles).toBe(true);
    expect(useExplorerStore.getState().systemsVisible.organs).toBe(true);

    // Toggle Muscles OFF
    store.toggleSystem('muscles');
    expect(useExplorerStore.getState().systemsVisible.muscles).toBe(false);

    // 3-way mode presets
    store.setViewMode('muscles');
    expect(useExplorerStore.getState().systemsVisible.muscles).toBe(true);
    expect(useExplorerStore.getState().systemsVisible.organs).toBe(false);
    expect(useExplorerStore.getState().systemsVisible.skeleton).toBe(false);

    store.setViewMode('skeleton');
    expect(useExplorerStore.getState().systemsVisible.skeleton).toBe(true);
    expect(useExplorerStore.getState().systemsVisible.muscles).toBe(false);

    store.setViewMode('internal');
    expect(useExplorerStore.getState().systemsVisible.organs).toBe(true);
    expect(useExplorerStore.getState().systemsVisible.skin).toBe(true);

    // Independent toggles: vessels, nervous, skin
    for (const sys of ['vessels', 'nervous', 'skin'] as const) {
      const before = useExplorerStore.getState().systemsVisible[sys];
      store.toggleSystem(sys);
      expect(useExplorerStore.getState().systemsVisible[sys]).toBe(!before);
      store.toggleSystem(sys);
      expect(useExplorerStore.getState().systemsVisible[sys]).toBe(before);
    }
  });
});
