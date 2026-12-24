import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  buildSkinWeightMorphTarget,
  computeRegionalMorphInfluences,
  computeWeightMorphInfluence,
} from './skinWeightMorph';
import { validateAssessmentInput } from './assessmentEvaluator';

describe('skinWeightMorph', () => {
  it('computes strictly increasing morph influences across 49, 75, 106, and 153 kg at 170 cm', () => {
    const m49 = computeWeightMorphInfluence(170, 49);
    const m75 = computeWeightMorphInfluence(170, 75);
    const m106 = computeWeightMorphInfluence(170, 106);
    const m153 = computeWeightMorphInfluence(170, 153);

    expect(m49).toBe(-0.35);
    expect(m75).toBeGreaterThan(m49);
    expect(m106).toBeGreaterThan(m75);
    expect(m153).toBe(1);
  });

  it('refines regional morphs independently when waist/hip/chest circumferences are provided', () => {
    const regional = computeRegionalMorphInfluences({
      heightCm: 170,
      weightKg: 75,
      waistCm: 112,
      hipCm: 96,
      chestCm: null,
    });
    expect(regional.abdomenWaist).toBeGreaterThan(0.7);
    expect(regional.hipsThighs).toBe(0);
    expect(regional.chestArms).toBe(computeWeightMorphInfluence(170, 75));
  });

  it('rejects impossible adult hip circumference (52 cm) during validation', () => {
    const errors = validateAssessmentInput({
      patientName: 'Test Patient',
      age: 55,
      heightCm: 170,
      weightKg: 75,
      vitals: {
        systolicBp: 120,
        diastolicBp: 80,
        heartRate: 72,
        spo2: 98,
        respiratoryRate: 16,
        bodyTemp: 36.8,
        bloodGlucose: 95,
        glucoseContext: 'fasting',
        painScore: 0,
        painRegion: 'none',
        waistCm: null,
        hipCm: 52,
        chestCm: null,
      },
    });
    expect(errors.hipCm).toBeDefined();
  });

  it('builds 3 relative morphAttributes.position with worldOffset (post-recenterPivots) and zero face/foot delta', () => {
    const offset = new THREE.Vector3(0, 0.835, 0);
    const geo = new THREE.BufferGeometry();
    // Local coordinates centered by offset (world Y = local Y + 0.835)
    const positions = new Float32Array([
      0, 1.55 - offset.y, 0.08,
      0, 1.04 - offset.y, 0.11,
      0.16, 0.65 - offset.y, 0.02,
      0, 1.26 - offset.y, 0.10,
      0.08, 0.05 - offset.y, 0.08,
    ]);
    const normals = new Float32Array([
      0, 0, 1,
      0, 0, 1,
      1, 0, 0,
      0, 0, 1,
      0, 1, 0,
    ]);
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));

    buildSkinWeightMorphTarget(geo, offset);

    expect(geo.morphTargetsRelative).toBe(true);
    const posTargets = geo.morphAttributes.position ?? [];
    expect(posTargets.length).toBe(3);

    // Head (index 0) and Foot (index 4) have zero relative delta across all 3 targets
    for (const target of posTargets) {
      expect(target.getX(0)).toBeCloseTo(0, 5);
      expect(target.getY(0)).toBeCloseTo(0, 5);
      expect(target.getZ(0)).toBeCloseTo(0, 5);
      expect(target.getX(4)).toBeCloseTo(0, 5);
      expect(target.getY(4)).toBeCloseTo(0, 5);
      expect(target.getZ(4)).toBeCloseTo(0, 5);
    }

    // Abdomen (index 1) has positive +Z delta in target[0]
    expect(posTargets[0].getZ(1)).toBeGreaterThan(0.06);

    // Thigh (index 2) has positive +X delta in target[1]
    expect(posTargets[1].getX(2)).toBeGreaterThan(0.03);

    // Chest (index 3) has positive +Z delta in target[2]
    expect(posTargets[2].getZ(3)).toBeGreaterThan(0.03);
  });
});
