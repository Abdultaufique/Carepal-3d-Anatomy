import { describe, expect, it } from 'vitest';
import {
  classifyMeshForCardiovascularFocus,
  classifyMeshForFocusMode,
  computeDiastolicPressureMetrics,
  computeHeartRateCycleMetrics,
  computeSystolicPressureWave,
  describeVitalPhysiology,
  FOCUS_ROLE_STYLES,
} from './anatomyFocusMaterials';

describe('anatomyFocusMaterials', () => {
  it('isolates heart & aorta, fades lungs/skeleton/skin, and hides unrelated organs for both sexes', () => {
    // Male Z-Anatomy
    expect(classifyMeshForCardiovascularFocus('Left ventricle', 'organs', 'male')).toBe('TARGET_ORGAN');
    expect(classifyMeshForCardiovascularFocus('Arch of aorta', 'vessels', 'male')).toBe('TARGET_ORGAN');
    expect(classifyMeshForCardiovascularFocus('Superior lobe of right lung', 'organs', 'male')).toBe('LUNG_CONTEXT');
    expect(classifyMeshForCardiovascularFocus('Body of sternum', 'skeleton', 'male')).toBe('TRANSLUCENT_SKELETON');
    expect(classifyMeshForCardiovascularFocus('Skin', 'skin', 'male')).toBe('GHOSTED_EXTERNAL_SKIN');
    expect(classifyMeshForCardiovascularFocus('Liver', 'organs', 'male')).toBe('HIDDEN_NON_TARGET');

    // Female Open Anatomy 3D
    expect(classifyMeshForCardiovascularFocus('heart', 'organs', 'female')).toBe('TARGET_ORGAN');
    expect(classifyMeshForCardiovascularFocus('aorta', 'vessels', 'female')).toBe('TARGET_ORGAN');
    expect(classifyMeshForCardiovascularFocus('lung_r', 'organs', 'female')).toBe('LUNG_CONTEXT');
    expect(classifyMeshForCardiovascularFocus('trachea', 'organs', 'female')).toBe('AIRWAY_CONTEXT');
    expect(classifyMeshForCardiovascularFocus('pulmonary_vessels', 'vessels', 'female')).toBe('PULMONARY_CONTEXT');
    expect(classifyMeshForCardiovascularFocus('sternum', 'skeleton', 'female')).toBe('TRANSLUCENT_SKELETON');
    expect(classifyMeshForCardiovascularFocus('skin', 'skin', 'female')).toBe('GHOSTED_EXTERNAL_SKIN');
    expect(classifyMeshForCardiovascularFocus('uterus', 'organs', 'female')).toBe('HIDDEN_NON_TARGET');

    expect(FOCUS_ROLE_STYLES.TARGET_ORGAN.opacity).toBe(1.0);
    expect(FOCUS_ROLE_STYLES.LUNG_CONTEXT.opacity).toBeCloseTo(0.2);
    expect(FOCUS_ROLE_STYLES.AIRWAY_CONTEXT.opacity).toBeCloseTo(0.15);
    expect(FOCUS_ROLE_STYLES.TRANSLUCENT_SKELETON.opacity).toBeLessThanOrEqual(0.05);
    expect(FOCUS_ROLE_STYLES.GHOSTED_EXTERNAL_SKIN.opacity).toBeLessThanOrEqual(0.05);
    expect(FOCUS_ROLE_STYLES.HIDDEN_NON_TARGET.visible).toBe(false);
  });

  it('increases systolic pressure-wave amplitude monotonically across 90..200 mmHg', () => {
    const vals = [90, 120, 150, 180, 200].map((s) => computeSystolicPressureWave(s, 80).peakAmplitude);
    for (let i = 1; i < vals.length; i++) {
      expect(vals[i]).toBeGreaterThan(vals[i - 1]);
    }
    expect(computeSystolicPressureWave(180, 80).afterloadLabel).toBe('High');
  });

  it('varies diastolic trough and pulse pressure independently while keeping systolic peak fixed', () => {
    const dbps = [50, 60, 80, 90, 100, 110];
    const results = dbps.map((d) => computeDiastolicPressureMetrics(120, d));
    const peak0 = results[0].systolicPeakLevel;

    for (let i = 0; i < results.length; i++) {
      expect(results[i].systolicPeakLevel).toBe(peak0);
      expect(results[i].pulsePressure).toBe(120 - dbps[i]);
      if (i > 0) {
        expect(results[i].diastolicTroughLevel).toBeGreaterThan(results[i - 1].diastolicTroughLevel);
      }
    }
    expect(results[0].coronaryPerfusionLabel).toBe('Reduced (Educational)');
    expect(results[2].svrLabel).toBe('Baseline');
    expect(results[5].svrLabel).toBe('High');
  });

  it('supports anatomical isolation and physiology notes for all 7 remaining vitals across both sexes', () => {
    expect(classifyMeshForFocusMode('Left ventricle', 'organs', 'HEART_RATE_FOCUS', 'male')).toBe('TARGET_ORGAN');
    expect(classifyMeshForFocusMode('lung_r', 'organs', 'SPO2_FOCUS', 'female')).toBe('TARGET_ORGAN');
    expect(classifyMeshForFocusMode('diaphragm', 'organs', 'RESPIRATORY_RATE_FOCUS', 'female')).toBe('TARGET_ORGAN');
    expect(classifyMeshForFocusMode('brain', 'organs', 'TEMPERATURE_FOCUS', 'female')).toBe('TARGET_ORGAN');
    expect(classifyMeshForFocusMode('Pancreas', 'organs', 'GLUCOSE_FOCUS', 'male')).toBe('TARGET_ORGAN');
    expect(classifyMeshForFocusMode('spinal_cord', 'nervous', 'PAIN_FOCUS', 'female')).toBe('TARGET_ORGAN');
    expect(classifyMeshForFocusMode('Urinary bladder', 'organs', 'URINE_OUTPUT_FOCUS', 'male')).toBe('TARGET_ORGAN');
    expect(classifyMeshForFocusMode('uterus', 'organs', 'URINE_OUTPUT_FOCUS', 'female')).toBe('SECONDARY_CONTEXT');

    expect(describeVitalPhysiology('HEART_RATE_FOCUS', 160)?.headline).toBe('Faster Cardiac Cycle');
    expect(describeVitalPhysiology('SPO2_FOCUS', 88)?.headline).toBe('Low Oxygen Saturation');
    expect(describeVitalPhysiology('RESPIRATORY_RATE_FOCUS', 35)?.headline).toContain('Tachypnoea');
    expect(describeVitalPhysiology('TEMPERATURE_FOCUS', 39)?.headline).toBe('Elevated Temperature');
    expect(describeVitalPhysiology('GLUCOSE_FOCUS', 250, 'post-meal')?.headline).toContain('Insulin');
    expect(describeVitalPhysiology('PAIN_FOCUS', 8)?.headline).toBe('Severe Pain Intensity');
    expect(describeVitalPhysiology('URINE_OUTPUT_FOCUS', 4.0)?.headline).toContain('Polyuria');
  });

  it('computes accurate cardiac cycle durations across 40..190 BPM', () => {
    const bpms = [40, 60, 76, 100, 120, 150, 190];
    const metrics = bpms.map((b) => computeHeartRateCycleMetrics(b));
    expect(metrics[0].cycleDurationSec).toBeCloseTo(1.5, 2);
    expect(metrics[1].cycleDurationSec).toBeCloseTo(1.0, 2);
    expect(metrics[4].cycleDurationSec).toBeCloseTo(0.5, 2);
    for (let i = 1; i < metrics.length; i++) {
      expect(metrics[i].cycleDurationMs).toBeLessThan(metrics[i - 1].cycleDurationMs);
      expect(metrics[i].myocardialDemandPct).toBeGreaterThanOrEqual(metrics[i - 1].myocardialDemandPct);
    }
  });
});
