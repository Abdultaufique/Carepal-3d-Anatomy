export interface CreatePatientInput {
  full_name: string;
  date_of_birth?: string | null;
  age_at_registration?: number | null;
  anatomical_reference?: 'male' | 'female' | 'child';
  height_cm?: number | null;
  weight_kg?: number | null;
  contact_information?: string | null;
}

export interface CreateAssessmentInput {
  recorded_by?: string | null;
  age_at_assessment?: number | null;
  height_cm: number;
  weight_kg: number;
  systolic_bp?: number | null;
  diastolic_bp?: number | null;
  heart_rate_bpm?: number | null;
  spo2_percent?: number | null;
  respiratory_rate?: number | null;
  body_temperature_celsius?: number | null;
  blood_glucose?: number | null;
  glucose_context?: 'fasting' | 'random' | 'post-meal';
  pain_score?: number | null;
  pain_region?: 'none' | 'head' | 'chest' | 'abdomen' | 'pelvis' | 'legs';
  notes?: string;
  anatomy_config_json?: string | null;
}

function isFiniteInRange(val: unknown, min: number, max: number): boolean {
  return typeof val === 'number' && Number.isFinite(val) && val >= min && val <= max;
}

export function validatePatientPayload(body: Record<string, unknown>): string[] {
  const errors: string[] = [];
  if (typeof body.full_name !== 'string' || body.full_name.trim().length === 0) {
    errors.push('full_name is required.');
  }
  if (
    body.age_at_registration !== undefined &&
    body.age_at_registration !== null &&
    !isFiniteInRange(body.age_at_registration, 0, 120)
  ) {
    errors.push('age_at_registration must be 0–120.');
  }
  if (
    body.anatomical_reference !== undefined &&
    !['male', 'female', 'child'].includes(String(body.anatomical_reference))
  ) {
    errors.push('anatomical_reference must be male, female, or child.');
  }
  if (
    body.height_cm !== undefined &&
    body.height_cm !== null &&
    !isFiniteInRange(body.height_cm, 45, 250)
  ) {
    errors.push('height_cm must be 45–250.');
  }
  if (
    body.weight_kg !== undefined &&
    body.weight_kg !== null &&
    !isFiniteInRange(body.weight_kg, 2, 300)
  ) {
    errors.push('weight_kg must be 2–300.');
  }
  return errors;
}

export function validateAssessmentPayload(body: Record<string, unknown>): string[] {
  const errors: string[] = [];
  if (!isFiniteInRange(body.height_cm, 45, 250)) {
    errors.push('height_cm is required and must be 45–250.');
  }
  if (!isFiniteInRange(body.weight_kg, 2, 300)) {
    errors.push('weight_kg is required and must be 2–300.');
  }
  if (
    body.age_at_assessment !== undefined &&
    body.age_at_assessment !== null &&
    !isFiniteInRange(body.age_at_assessment, 0, 120)
  ) {
    errors.push('age_at_assessment must be 0–120.');
  }

  const sys = body.systolic_bp;
  const dia = body.diastolic_bp;
  if (sys !== undefined && sys !== null && !isFiniteInRange(sys, 40, 280)) {
    errors.push('systolic_bp must be 40–280.');
  }
  if (dia !== undefined && dia !== null && !isFiniteInRange(dia, 20, 180)) {
    errors.push('diastolic_bp must be 20–180.');
  }
  if (typeof sys === 'number' && typeof dia === 'number' && sys <= dia) {
    errors.push('systolic_bp must be greater than diastolic_bp.');
  }
  if (
    body.heart_rate_bpm !== undefined &&
    body.heart_rate_bpm !== null &&
    !isFiniteInRange(body.heart_rate_bpm, 25, 240)
  ) {
    errors.push('heart_rate_bpm must be 25–240.');
  }
  if (
    body.spo2_percent !== undefined &&
    body.spo2_percent !== null &&
    !isFiniteInRange(body.spo2_percent, 50, 100)
  ) {
    errors.push('spo2_percent must be 50–100.');
  }
  if (
    body.respiratory_rate !== undefined &&
    body.respiratory_rate !== null &&
    !isFiniteInRange(body.respiratory_rate, 4, 60)
  ) {
    errors.push('respiratory_rate must be 4–60.');
  }
  if (
    body.body_temperature_celsius !== undefined &&
    body.body_temperature_celsius !== null &&
    !isFiniteInRange(body.body_temperature_celsius, 30, 43)
  ) {
    errors.push('body_temperature_celsius must be 30.0–43.0.');
  }
  if (
    body.blood_glucose !== undefined &&
    body.blood_glucose !== null &&
    !isFiniteInRange(body.blood_glucose, 20, 700)
  ) {
    errors.push('blood_glucose must be 20–700.');
  }
  if (
    body.glucose_context !== undefined &&
    !['fasting', 'random', 'post-meal'].includes(String(body.glucose_context))
  ) {
    errors.push('glucose_context must be fasting, random, or post-meal.');
  }
  if (
    body.pain_score !== undefined &&
    body.pain_score !== null &&
    !isFiniteInRange(body.pain_score, 0, 10)
  ) {
    errors.push('pain_score must be 0–10.');
  }
  return errors;
}
