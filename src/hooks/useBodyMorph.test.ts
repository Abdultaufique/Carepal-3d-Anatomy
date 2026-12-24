import { describe, expect, it } from 'vitest';
import { computeBodyMorph, estimateBodyFatPct } from './useBodyMorph';

describe('useBodyMorph (Prompt v12 calibrated)', () => {
  it('returns unmodified base body (multipliers ~1.00 ±2%) at 170 cm, 64 kg (BMI 22.1)', () => {
    const base = computeBodyMorph({ heightCm: 170, weightKg: 64, bodyFatPct: null });
    expect(base.heightScale).toBe(1);
    expect(base.rawBmi).toBe(22.1);
    expect(base.bmiCategory).toBe('Typical range');
    expect(Math.abs(base.multipliers.belly - 1.0)).toBeLessThanOrEqual(0.02);
    expect(Math.abs(base.multipliers.hips - 1.0)).toBeLessThanOrEqual(0.02);
    expect(Math.abs(base.multipliers.thighs - 1.0)).toBeLessThanOrEqual(0.02);
    expect(Math.abs(base.multipliers.upperArm - 1.0)).toBeLessThanOrEqual(0.02);
    expect(Math.abs(base.multipliers.chest - 1.0)).toBeLessThanOrEqual(0.02);
  });

  it('matches target girth multipliers across BMI 17, 22, 27, 32, 38, 45', () => {
    const b17 = computeBodyMorph({ heightCm: 170, weightKg: 49.1 }); // BMI 17.0
    const b22 = computeBodyMorph({ heightCm: 170, weightKg: 63.6 }); // BMI 22.0
    const b27 = computeBodyMorph({ heightCm: 170, weightKg: 78.0 }); // BMI 27.0
    const b32 = computeBodyMorph({ heightCm: 170, weightKg: 92.5 }); // BMI 32.0
    const b38 = computeBodyMorph({ heightCm: 170, weightKg: 109.8 }); // BMI 38.0
    const b45 = computeBodyMorph({ heightCm: 170, weightKg: 130.1 }); // BMI 45.0

    expect(b17.multipliers.belly).toBeCloseTo(0.93, 2);
    expect(b22.multipliers.belly).toBeCloseTo(1.00, 2);
    expect(b27.multipliers.belly).toBeCloseTo(1.12, 2);
    expect(b32.multipliers.belly).toBeCloseTo(1.24, 2);
    expect(b38.multipliers.belly).toBeCloseTo(1.38, 2);
    expect(b45.multipliers.belly).toBeCloseTo(1.52, 2);
    expect(b45.multipliers.hips).toBeCloseTo(1.30, 2);
    expect(b45.multipliers.thighs).toBeCloseTo(1.34, 2);
    expect(b45.multipliers.upperArm).toBeCloseTo(1.28, 2);
    expect(b45.multipliers.chest).toBeCloseTo(1.18, 2);
  });

  it('computes Deurenberg auto-estimate and caps manual bodyFatPct shift to ±30%', () => {
    const est = estimateBodyFatPct(35.3, 24, 'male');
    expect(est).toBeCloseTo(1.2 * 35.3 + 0.23 * 24 - 10.8 - 5.4, 1);

    const noFat = computeBodyMorph({ heightCm: 170, weightKg: 102, ageYears: 24, sex: 'male', bodyFatPct: null });
    const extremeFat = computeBodyMorph({ heightCm: 170, weightKg: 102, ageYears: 24, sex: 'male', bodyFatPct: 55 });
    expect(extremeFat.adiposity - noFat.adiposity).toBeLessThanOrEqual(Math.abs(noFat.adiposity) * 0.3 + 0.001);
  });

  it('uses neutral BMI labels without Obese/Obesity', () => {
    const high = computeBodyMorph({ heightCm: 170, weightKg: 102 });
    expect(high.rawBmi).toBe(35.3);
    expect(high.bmiCategory).toBe('High BMI');
  });
});
