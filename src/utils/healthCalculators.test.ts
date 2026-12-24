import { describe, expect, it } from 'vitest';
import { calculateBmi, getSafeListeningTime } from './healthCalculators';

describe('healthCalculators', () => {
  it('computes BMI and neutral category labels accurately', () => {
    expect(calculateBmi(52, 175).category).toBe('Low BMI');
    expect(calculateBmi(70, 175).category).toBe('Typical range');
    expect(calculateBmi(82, 175).category).toBe('Higher BMI');
    expect(calculateBmi(98, 175).category).toBe('High BMI');
  });

  it('computes dB safe listening zones and NIOSH-style halving', () => {
    expect(getSafeListeningTime(55).zone).toBe('Safe');
    expect(getSafeListeningTime(78).zone).toBe('Loud');
    const at85 = getSafeListeningTime(85);
    const at88 = getSafeListeningTime(88);
    expect(at85.zone).toBe('Harmful');
    expect(at85.safeDurationLabel).toContain('8.0 hrs');
    expect(at88.safeDurationLabel).toContain('4.0 hrs');
  });
});
