import { describe, expect, it } from 'vitest';
import {
  evaluateVitalStatus,
  getOrganWorstStatus,
  getVitalConfig,
  STATUS_COLORS,
} from './vitalsEvaluator';

describe('vitalsEvaluator', () => {
  it('classifies normal, low, borderline, and critical heart rates accurately', () => {
    const hrConfig = getVitalConfig('heartRate');
    expect(evaluateVitalStatus(72, hrConfig)).toBe('normal');
    expect(evaluateVitalStatus(48, hrConfig)).toBe('low');
    expect(evaluateVitalStatus(108, hrConfig)).toBe('borderline');
    expect(evaluateVitalStatus(135, hrConfig)).toBe('critical');
  });

  it('maps statuses to expected CarePal semantic colors', () => {
    expect(STATUS_COLORS.low.hex).toBe('#38BDF8');
    expect(STATUS_COLORS.normal.hex).toBe('#22C55E');
    expect(STATUS_COLORS.borderline.hex).toBe('#F59E0B');
    expect(STATUS_COLORS.critical.hex).toBe('#EF4444');
  });

  it('derives organ worst status from linked vitals', () => {
    const vitals = {
      heartRate: 72,
      spo2: 98,
      systolicBp: 155, // critical for heart & kidneys
      diastolicBp: 78,
      hrv: 50,
      bloodSugar: 95,
      bodyTemp: 36.7,
      sleepHours: 7.5,
      steps: 8000,
      urineOutput: 1.8,
      hearingDb: 50,
    };
    expect(getOrganWorstStatus('heart', vitals)).toBe('critical');
    expect(getOrganWorstStatus('lungs', vitals)).toBe('normal');
  });
});
