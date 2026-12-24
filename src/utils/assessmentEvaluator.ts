import type {
  AssessmentVitals,
  GlucoseContext,
  PatientAssessment,
  VitalEvaluationResult,
  VitalFocusKey,
} from '../types/assessment';

export function computeBmi(heightCm: number, weightKg: number): number {
  if (!Number.isFinite(heightCm) || !Number.isFinite(weightKg) || heightCm <= 0 || weightKg <= 0) {
    return 0;
  }
  const hM = heightCm / 100;
  return Number((weightKg / (hM * hM)).toFixed(1));
}

export function validateAssessmentInput(draft: {
  patientName: string;
  age: number;
  heightCm: number;
  weightKg: number;
  vitals: AssessmentVitals;
}): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!draft.patientName.trim()) {
    errors.patientName = 'Patient name or identifier is required.';
  }
  if (!Number.isFinite(draft.age) || draft.age < 1 || draft.age > 120) {
    errors.age = 'Age must be between 1 and 120 years.';
  }
  if (!Number.isFinite(draft.heightCm) || draft.heightCm < 45 || draft.heightCm > 250) {
    errors.heightCm = 'Height must be between 45 and 250 cm.';
  }
  if (!Number.isFinite(draft.weightKg) || draft.weightKg < 2 || draft.weightKg > 300) {
    errors.weightKg = 'Weight must be between 2 and 300 kg.';
  }

  const v = draft.vitals;
  if (v.systolicBp !== null && (!Number.isFinite(v.systolicBp) || v.systolicBp < 40 || v.systolicBp > 280)) {
    errors.systolicBp = 'Systolic BP must be 40–280 mmHg.';
  }
  if (v.diastolicBp !== null && (!Number.isFinite(v.diastolicBp) || v.diastolicBp < 20 || v.diastolicBp > 180)) {
    errors.diastolicBp = 'Diastolic BP must be 20–180 mmHg.';
  }
  if (
    v.systolicBp !== null &&
    v.diastolicBp !== null &&
    v.systolicBp <= v.diastolicBp
  ) {
    errors.systolicBp = 'Systolic BP must be higher than Diastolic BP.';
  }
  if (v.heartRate !== null && (!Number.isFinite(v.heartRate) || v.heartRate < 25 || v.heartRate > 240)) {
    errors.heartRate = 'Heart rate must be 25–240 bpm.';
  }
  if (v.spo2 !== null && (!Number.isFinite(v.spo2) || v.spo2 < 50 || v.spo2 > 100)) {
    errors.spo2 = 'SpO2 must be 50–100%.';
  }
  if (
    v.respiratoryRate !== null &&
    (!Number.isFinite(v.respiratoryRate) || v.respiratoryRate < 4 || v.respiratoryRate > 60)
  ) {
    errors.respiratoryRate = 'Respiratory rate must be 4–60 breaths/min.';
  }
  if (v.bodyTemp !== null && (!Number.isFinite(v.bodyTemp) || v.bodyTemp < 30 || v.bodyTemp > 43)) {
    errors.bodyTemp = 'Temperature must be 30.0–43.0 °C.';
  }
  if (v.bloodGlucose !== null && (!Number.isFinite(v.bloodGlucose) || v.bloodGlucose < 20 || v.bloodGlucose > 700)) {
    errors.bloodGlucose = 'Blood glucose must be 20–700 mg/dL.';
  }
  if (v.painScore !== null && (!Number.isFinite(v.painScore) || v.painScore < 0 || v.painScore > 10)) {
    errors.painScore = 'Pain score must be 0–10.';
  }
  const isAdult = Number.isFinite(draft.age) && draft.age >= 18;
  const [minWaist, maxWaist] = isAdult ? [50, 200] : [40, 160];
  const [minHip, maxHip] = isAdult ? [65, 200] : [45, 170];
  const [minChest, maxChest] = isAdult ? [60, 200] : [45, 160];

  if (
    v.waistCm !== undefined &&
    v.waistCm !== null &&
    (!Number.isFinite(v.waistCm) || v.waistCm < minWaist || v.waistCm > maxWaist)
  ) {
    errors.waistCm = isAdult
      ? `Waist (${v.waistCm} cm) is outside adult range (${minWaist}–${maxWaist} cm). Please verify.`
      : `Waist circumference must be ${minWaist}–${maxWaist} cm.`;
  }
  if (
    v.hipCm !== undefined &&
    v.hipCm !== null &&
    (!Number.isFinite(v.hipCm) || v.hipCm < minHip || v.hipCm > maxHip)
  ) {
    errors.hipCm = isAdult
      ? `Hip (${v.hipCm} cm) is outside adult range (${minHip}–${maxHip} cm). Please verify.`
      : `Hip circumference must be ${minHip}–${maxHip} cm.`;
  }
  if (
    v.chestCm !== undefined &&
    v.chestCm !== null &&
    (!Number.isFinite(v.chestCm) || v.chestCm < minChest || v.chestCm > maxChest)
  ) {
    errors.chestCm = isAdult
      ? `Chest (${v.chestCm} cm) is outside adult range (${minChest}–${maxChest} cm). Please verify.`
      : `Chest circumference must be ${minChest}–${maxChest} cm.`;
  }

  return errors;
}

function ageBand(age: number): 'child' | 'adolescent' | 'adult' {
  if (age < 12) return 'child';
  if (age < 18) return 'adolescent';
  return 'adult';
}

function glucoseThreshold(ctx: GlucoseContext): {
  low: number;
  normalMax: number;
  borderlineMax: number;
  rangeLabel: string;
} {
  if (ctx === 'fasting') {
    return { low: 70, normalMax: 99, borderlineMax: 125, rangeLabel: '70–99 mg/dL (Fasting)' };
  }
  if (ctx === 'post-meal') {
    return { low: 70, normalMax: 139, borderlineMax: 199, rangeLabel: '70–139 mg/dL (Post-meal)' };
  }
  return { low: 70, normalMax: 139, borderlineMax: 199, rangeLabel: '70–139 mg/dL (Random)' };
}

export function evaluateAssessmentVital(
  key: VitalFocusKey,
  assessment: Pick<PatientAssessment, 'age' | 'vitals'>
): VitalEvaluationResult {
  const { age, vitals } = assessment;
  const band = ageBand(age);

  if (key === 'heartRate') {
    const val = vitals.heartRate;
    const [min, max, critHigh] =
      band === 'child' ? [70, 120, 150] : band === 'adolescent' ? [60, 105, 130] : [60, 100, 125];
    const ref = `${min}–${max} bpm (${band})`;
    if (val === null) {
      return {
        status: 'unavailable',
        valueLabel: 'Not recorded',
        unit: 'bpm',
        referenceRange: ref,
        interpretation: 'Heart rate has not been entered for this assessment.',
      };
    }
    if (val < min) {
      return {
        status: val < min - 12 ? 'critical' : 'low',
        valueLabel: `${val}`,
        unit: 'bpm',
        referenceRange: ref,
        interpretation: 'Heart rate is below the typical resting reference interval for this age group.',
        caution: 'Recommend clinical review if accompanied by dizziness or fatigue.',
      };
    }
    if (val <= max) {
      return {
        status: 'normal',
        valueLabel: `${val}`,
        unit: 'bpm',
        referenceRange: ref,
        interpretation: 'Cardiac contraction frequency is within the expected resting reference interval.',
      };
    }
    return {
      status: val >= critHigh ? 'critical' : 'borderline',
      valueLabel: `${val}`,
      unit: 'bpm',
      referenceRange: ref,
      interpretation: 'Elevated resting heart rate increases cardiac cycle frequency.',
      caution: 'Outside reference interval — seek clinical review if persistent.',
    };
  }

  if (key === 'bloodPressure') {
    const sys = vitals.systolicBp;
    const dia = vitals.diastolicBp;
    if (band === 'child') {
      return {
        status: sys === null || dia === null ? 'unavailable' : 'normal',
        valueLabel: sys !== null && dia !== null ? `${sys}/${dia}` : 'Not recorded',
        unit: 'mmHg',
        referenceRange: 'Interpretation unavailable (pediatric percentile tables required)',
        interpretation:
          'Pediatric blood pressure depends on age, sex, and height percentiles; use pediatric clinical charts.',
      };
    }
    const ref = '90–120 / 60–80 mmHg';
    if (sys === null || dia === null) {
      return {
        status: 'unavailable',
        valueLabel: 'Not recorded',
        unit: 'mmHg',
        referenceRange: ref,
        interpretation: 'Both systolic and diastolic readings are needed for blood pressure interpretation.',
      };
    }
    if (sys < 90 || dia < 60) {
      return {
        status: sys < 80 ? 'critical' : 'low',
        valueLabel: `${sys}/${dia}`,
        unit: 'mmHg',
        referenceRange: ref,
        interpretation: 'Lower arterial pressure reading; evaluate perfusion and hydration status clinically.',
        caution: 'Outside reference interval — clinical review advised.',
      };
    }
    if (sys <= 129 && dia <= 84) {
      return {
        status: 'normal',
        valueLabel: `${sys}/${dia}`,
        unit: 'mmHg',
        referenceRange: ref,
        interpretation: 'Arterial pressure is within the typical adult resting reference interval.',
      };
    }
    const isCrit = sys >= 160 || dia >= 100;
    return {
      status: isCrit ? 'critical' : 'borderline',
      valueLabel: `${sys}/${dia}`,
      unit: 'mmHg',
      referenceRange: ref,
      interpretation: 'Elevated arterial pressure increases left-ventricular and aortic wall load.',
      caution: 'Outside reference interval — recommend clinician verification.',
    };
  }

  if (key === 'spo2') {
    const val = vitals.spo2;
    const ref = '95–100%';
    if (val === null) {
      return {
        status: 'unavailable',
        valueLabel: 'Not recorded',
        unit: '%',
        referenceRange: ref,
        interpretation: 'Pulse oximetry (SpO2) has not been entered.',
      };
    }
    if (val >= 95) {
      return {
        status: 'normal',
        valueLabel: `${val}`,
        unit: '%',
        referenceRange: ref,
        interpretation: 'Oxygen saturation indicates adequate alveolar-capillary oxygen transport.',
      };
    }
    return {
      status: val < 90 ? 'critical' : 'borderline',
      valueLabel: `${val}`,
      unit: '%',
      referenceRange: ref,
      interpretation: 'Reduced peripheral oxygen saturation; verify sensor placement and respiratory status.',
      caution: 'SpO2 < 95% warrants prompt clinical review.',
    };
  }

  if (key === 'respiratoryRate') {
    const val = vitals.respiratoryRate;
    const [min, max, critHigh] =
      band === 'child' ? [18, 30, 38] : [12, 20, 28];
    const ref = `${min}–${max} breaths/min (${band})`;
    if (val === null) {
      return {
        status: 'unavailable',
        valueLabel: 'Not recorded',
        unit: 'breaths/min',
        referenceRange: ref,
        interpretation: 'Respiratory rate has not been entered.',
      };
    }
    if (val < min) {
      return {
        status: val < min - 4 ? 'critical' : 'low',
        valueLabel: `${val}`,
        unit: 'breaths/min',
        referenceRange: ref,
        interpretation: 'Breathing frequency is below the typical resting reference interval.',
        caution: 'Outside reference interval — clinical review recommended.',
      };
    }
    if (val <= max) {
      return {
        status: 'normal',
        valueLabel: `${val}`,
        unit: 'breaths/min',
        referenceRange: ref,
        interpretation: 'Lung expansion and relaxation cadence is within the expected resting interval.',
      };
    }
    return {
      status: val >= critHigh ? 'critical' : 'borderline',
      valueLabel: `${val}`,
      unit: 'breaths/min',
      referenceRange: ref,
      interpretation: 'Increased breathing rate speeds thoracic and pulmonary expansion cycles.',
      caution: 'Outside reference interval — clinical evaluation recommended.',
    };
  }

  if (key === 'bodyTemp') {
    const val = vitals.bodyTemp;
    const ref = '36.1–37.4 °C';
    if (val === null) {
      return {
        status: 'unavailable',
        valueLabel: 'Not recorded',
        unit: '°C',
        referenceRange: ref,
        interpretation: 'Body temperature has not been entered.',
      };
    }
    if (val < 36.1) {
      return {
        status: val <= 35.4 ? 'critical' : 'low',
        valueLabel: `${val.toFixed(1)}`,
        unit: '°C',
        referenceRange: ref,
        interpretation: 'Below typical normothermic range; peripheral thermoregulation conservation.',
        caution: 'Low temperature reading — verify and review clinically.',
      };
    }
    if (val <= 37.4) {
      return {
        status: 'normal',
        valueLabel: `${val.toFixed(1)}`,
        unit: '°C',
        referenceRange: ref,
        interpretation: 'Core temperature is within the normothermic reference interval.',
      };
    }
    return {
      status: val >= 38.5 ? 'critical' : 'borderline',
      valueLabel: `${val.toFixed(1)}`,
      unit: '°C',
      referenceRange: ref,
      interpretation: 'Elevated body temperature activates cutaneous heat-dissipation response.',
      caution: 'Elevated temperature — clinical review advised.',
    };
  }

  if (key === 'bloodGlucose') {
    const val = vitals.bloodGlucose;
    const th = glucoseThreshold(vitals.glucoseContext);
    if (val === null) {
      return {
        status: 'unavailable',
        valueLabel: 'Not recorded',
        unit: 'mg/dL',
        referenceRange: th.rangeLabel,
        contextLabel: vitals.glucoseContext,
        interpretation: 'Blood glucose has not been entered.',
      };
    }
    if (val < th.low) {
      return {
        status: val < 55 ? 'critical' : 'low',
        valueLabel: `${val}`,
        unit: 'mg/dL',
        referenceRange: th.rangeLabel,
        contextLabel: vitals.glucoseContext,
        interpretation: 'Low blood glucose reading; hepatic glycogenolysis and counter-regulation activate.',
        caution: 'Hypoglycemic range — immediate clinical attention if symptomatic.',
      };
    }
    if (val <= th.normalMax) {
      return {
        status: 'normal',
        valueLabel: `${val}`,
        unit: 'mg/dL',
        referenceRange: th.rangeLabel,
        contextLabel: vitals.glucoseContext,
        interpretation: 'Glucose reading is within the expected range for this measurement context.',
      };
    }
    return {
      status: val > th.borderlineMax ? 'critical' : 'borderline',
      valueLabel: `${val}`,
      unit: 'mg/dL',
      referenceRange: th.rangeLabel,
      contextLabel: vitals.glucoseContext,
      interpretation: 'Elevated glucose level increases pancreatic beta-cell insulin signaling demand.',
      caution: 'Outside context reference range — recommend clinician review.',
    };
  }

  // painScore
  const pain = vitals.painScore;
  const ref = '0–10 numerical scale';
  if (pain === null) {
    return {
      status: 'unavailable',
      valueLabel: 'Not recorded',
      unit: '/10',
      referenceRange: ref,
      interpretation: 'Pain score has not been recorded.',
    };
  }
  return {
    status: pain === 0 ? 'normal' : pain <= 4 ? 'borderline' : 'critical',
    valueLabel: `${pain}`,
    unit: '/10',
    referenceRange: ref,
    interpretation:
      pain === 0
        ? 'No pain reported.'
        : `Reported discomfort (${pain}/10)${vitals.painRegion !== 'none' ? ` localized to ${vitals.painRegion}` : ''}. Pain score is subjective and does not diagnose a cause.`,
    caution: pain >= 7 ? 'Severe pain reported — prompt clinical assessment recommended.' : undefined,
  };
}

/**
 * Age-aware anthropometric plausibility check (warns on unusual combinations
 * like adult age >= 18 with height < 120 cm, without silently substituting values).
 */
export function validateAnthropometricPlausibility(input: {
  age: number;
  heightCm: number;
  weightKg: number;
}): { isUnusual: boolean; warnings: string[] } {
  const warnings: string[] = [];
  const { age, heightCm, weightKg } = input;
  const bmi = computeBmi(heightCm, weightKg);

  if (Number.isFinite(age) && age >= 18 && Number.isFinite(heightCm)) {
    if (heightCm < 120) {
      warnings.push(
        `Height (${heightCm} cm) is unusually low for an adult (${age} yrs). Please verify or confirm.`
      );
    } else if (heightCm > 230) {
      warnings.push(
        `Height (${heightCm} cm) is unusually tall (${age} yrs). Please verify or confirm.`
      );
    }
  }
  if (Number.isFinite(age) && age < 12 && Number.isFinite(heightCm) && heightCm > 180) {
    warnings.push(`Height (${heightCm} cm) is unusual for age ${age} yrs. Please verify.`);
  }
  if (bmi > 0 && (bmi < 12 || bmi > 55)) {
    warnings.push(
      `Derived BMI (${bmi}) is outside typical clinical bounds (12–55). Please verify height and weight.`
    );
  }
  return { isUnusual: warnings.length > 0, warnings };
}

/**
 * Compute honest, bounded uniform reference scale from height.
 * Static Z-Anatomy GLBs have no validated weight/age morph targets,
 * so weight and age do not deform geometry.
 */
export function computeAvatarScaleFromAnthropometry(
  heightCm: number,
  weightKg: number
): { heightScale: number; girthScale: number; bmi: number } {
  const safeH = Number.isFinite(heightCm) ? Math.max(115, Math.min(210, heightCm)) : 170;
  const safeW = Number.isFinite(weightKg) ? Math.max(20, Math.min(180, weightKg)) : 70;
  const bmi = computeBmi(safeH, safeW);
  const heightScale = Number((safeH / 170).toFixed(3));
  // Bounded external silhouette factor based on BMI relative to 22.5 (never extreme)
  const bmiRatio = bmi > 0 ? Math.sqrt(bmi / 22.5) : 1;
  const girthScale = Number(Math.max(0.88, Math.min(1.18, bmiRatio)).toFixed(3));
  return { heightScale, girthScale, bmi };
}
