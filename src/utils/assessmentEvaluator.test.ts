import { describe, expect, it } from 'vitest';
import { useAppStore } from '../stores/useAppStore';
import type { PatientAssessment } from '../types/assessment';
import {
  computeAvatarScaleFromAnthropometry,
  computeBmi,
  evaluateAssessmentVital,
  validateAnthropometricPlausibility,
  validateAssessmentInput,
} from './assessmentEvaluator';

describe('Nurse Assessment evaluator & store separation', () => {
  it('validates impossible inputs and rejects systolic <= diastolic', () => {
    const errors = validateAssessmentInput({
      patientName: '',
      age: 150,
      heightCm: 20,
      weightKg: 400,
      vitals: {
        systolicBp: 80,
        diastolicBp: 90,
        heartRate: 300,
        spo2: 30,
        respiratoryRate: 80,
        bodyTemp: 46,
        bloodGlucose: 10,
        glucoseContext: 'fasting',
        painScore: 12,
        painRegion: 'none',
      },
    });
    expect(Object.keys(errors).length).toBeGreaterThanOrEqual(10);
  });

  it('keeps missing readings as unavailable without silently substituting normal values', () => {
    const res = evaluateAssessmentVital('heartRate', {
      age: 45,
      vitals: {
        systolicBp: null,
        diastolicBp: null,
        heartRate: null,
        spo2: null,
        respiratoryRate: null,
        bodyTemp: null,
        bloodGlucose: null,
        glucoseContext: 'fasting',
        painScore: null,
        painRegion: 'none',
      },
    });
    expect(res.status).toBe('unavailable');
    expect(res.valueLabel).toBe('Not recorded');
  });

  it('uses age-appropriate and glucose-context-appropriate reference ranges', () => {
    const childBp = evaluateAssessmentVital('bloodPressure', {
      age: 8,
      vitals: {
        systolicBp: 100,
        diastolicBp: 65,
        heartRate: 95,
        spo2: 98,
        respiratoryRate: 22,
        bodyTemp: 36.8,
        bloodGlucose: 115,
        glucoseContext: 'fasting',
        painScore: 0,
        painRegion: 'none',
      },
    });
    expect(childBp.referenceRange).toContain('Interpretation unavailable');

    const fastingHigh = evaluateAssessmentVital('bloodGlucose', {
      age: 50,
      vitals: {
        systolicBp: 120,
        diastolicBp: 80,
        heartRate: 72,
        spo2: 98,
        respiratoryRate: 16,
        bodyTemp: 36.8,
        bloodGlucose: 120,
        glucoseContext: 'fasting',
        painScore: 0,
        painRegion: 'none',
      },
    });
    expect(fastingHigh.status).toBe('borderline');

    const postMealNormal = evaluateAssessmentVital('bloodGlucose', {
      age: 50,
      vitals: {
        systolicBp: 120,
        diastolicBp: 80,
        heartRate: 72,
        spo2: 98,
        respiratoryRate: 16,
        bodyTemp: 36.8,
        bloodGlucose: 120,
        glucoseContext: 'post-meal',
        painScore: 0,
        painRegion: 'none',
      },
    });
    expect(postMealNormal.status).toBe('normal');
  });

  it('computes bounded avatar proportions from height and weight', () => {
    expect(computeBmi(180, 81)).toBe(25);
    const tallHeavy = computeAvatarScaleFromAnthropometry(195, 110);
    expect(tallHeavy.heightScale).toBeGreaterThan(1.1);
    expect(tallHeavy.girthScale).toBeLessThanOrEqual(1.18);
  });

  it('saves and selects patient assessments without overwriting user account profile', () => {
    const store = useAppStore.getState();
    const originalProfileName = store.profile.name;

    const record: PatientAssessment = {
      id: 'test-assess-1',
      patientName: 'Ward Patient 104',
      age: 68,
      sex: 'female',
      heightCm: 160,
      weightKg: 64,
      bmi: 25,
      vitals: {
        systolicBp: 142,
        diastolicBp: 88,
        heartRate: 92,
        spo2: 94,
        respiratoryRate: 22,
        bodyTemp: 37.9,
        bloodGlucose: 155,
        glucoseContext: 'post-meal',
        painScore: 4,
        painRegion: 'chest',
      },
      recordedAt: new Date().toISOString(),
      status: 'active',
      operatorId: 'RN-02',
      source: 'nurse-entry',
      clinicalNotes: 'Mild dyspnea on exertion.',
    };

    store.saveAssessment(record);
    const updated = useAppStore.getState();
    expect(updated.activeAssessmentId).toBe('test-assess-1');
    expect(updated.vitals.heartRate).toBe(92);
    expect(updated.respiratoryRate).toBe(22);
    expect(updated.selectedModelId).toBe('female-adult');
    expect(updated.profile.name).toBe(originalProfileName);
  });

  it('validates Profiles A-D and flags unusual adult anthropometric combinations (55y, 76cm, 146kg)', () => {
    const profiles = [
      { name: 'Profile A', age: 25, heightCm: 160, weightKg: 55, expectedBmi: 21.5 },
      { name: 'Profile B', age: 55, heightCm: 175, weightKg: 75, expectedBmi: 24.5 },
      { name: 'Profile C', age: 55, heightCm: 207, weightKg: 70, expectedBmi: 16.3 },
      { name: 'Profile D', age: 75, heightCm: 175, weightKg: 100, expectedBmi: 32.7 },
    ];

    for (const p of profiles) {
      expect(computeBmi(p.heightCm, p.weightKg)).toBe(p.expectedBmi);
      const pl = validateAnthropometricPlausibility(p);
      expect(pl.isUnusual).toBe(false);
    }

    const unusual = validateAnthropometricPlausibility({
      age: 55,
      heightCm: 76,
      weightKg: 146,
    });
    expect(unusual.isUnusual).toBe(true);
    expect(unusual.warnings.length).toBeGreaterThanOrEqual(2);
  });
});
