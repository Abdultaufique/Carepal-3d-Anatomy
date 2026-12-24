import { useAppStore } from '../stores/useAppStore';
import { computeBmi } from './assessmentEvaluator';

/**
 * Single authoritative active patient context across CarePal pages.
 * Uses the active Nurse Assessment when selected, falling back to the
 * account profile without overwriting it.
 */
export function useActivePatientContext() {
  const { profile, assessments, activeAssessmentId } = useAppStore();
  const active = assessments.find((a) => a.id === activeAssessmentId) ?? null;

  if (active) {
    return {
      isAssessmentActive: true,
      patientName: active.patientName,
      age: active.age,
      sex: active.sex,
      heightCm: active.heightCm,
      weightKg: active.weightKg,
      bmi: active.bmi,
    };
  }

  return {
    isAssessmentActive: false,
    patientName: profile.name,
    age: profile.age,
    sex: profile.sex,
    heightCm: profile.heightCm,
    weightKg: profile.weightKg,
    bmi: computeBmi(profile.heightCm, profile.weightKg),
  };
}
