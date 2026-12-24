import { describe, expect, it, beforeEach } from 'vitest';
import { calculateBmi } from './healthCalculators';
import { computeBmi } from './assessmentEvaluator';
import { useAppStore } from '../stores/useAppStore';

describe('Patient Data -> Insights Body Measurements synchronization', () => {
  beforeEach(() => {
    useAppStore.setState({
      draftPatientPreview: null,
      bodyMeasurementsReturnToNurse: false,
      activeAssessmentId: null,
    });
  });

  it('computes BMI accurately across height and weight combinations', () => {
    expect(computeBmi(170, 70)).toBe(24.2);
    expect(computeBmi(170, 80)).toBe(27.7);
    expect(computeBmi(180, 80)).toBe(24.7);

    expect(calculateBmi(70, 170).bmi).toBe(24.2);
    expect(calculateBmi(80, 170).bmi).toBe(27.7);
    expect(calculateBmi(80, 180).bmi).toBe(24.7);
  });

  it('synchronizes live draftPatientPreview measurements without overwriting saved profile', () => {
    const initialProfile = useAppStore.getState().profile;

    useAppStore.getState().setDraftPatientPreview({
      patientName: 'Test Patient',
      age: 34,
      sex: 'female',
      heightCm: 165,
      weightKg: 60,
      waistCm: null,
      hipCm: 96,
      chestCm: null,
    });

    const state = useAppStore.getState();
    expect(state.draftPatientPreview).toEqual({
      patientName: 'Test Patient',
      age: 34,
      sex: 'female',
      heightCm: 165,
      weightKg: 60,
      waistCm: null,
      hipCm: 96,
      chestCm: null,
    });
    expect(state.profile).toEqual(initialProfile);
  });

  it('tracks return-to-nurse navigation flag for Body Measurements shortcut', () => {
    useAppStore.getState().setBodyMeasurementsReturnToNurse(true);
    expect(useAppStore.getState().bodyMeasurementsReturnToNurse).toBe(true);

    useAppStore.getState().setBodyMeasurementsReturnToNurse(false);
    expect(useAppStore.getState().bodyMeasurementsReturnToNurse).toBe(false);
  });
});
