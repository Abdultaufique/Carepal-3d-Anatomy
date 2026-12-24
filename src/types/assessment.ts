import type { PatientSex } from './index';
import type { PatientAnatomyConfig } from '../utils/patientAnatomyConfig';

export type GlucoseContext = 'fasting' | 'random' | 'post-meal';
export type AssessmentStatus = 'draft' | 'active' | 'archived';
export type AssessmentSource = 'nurse-entry' | 'demo';
export type PainRegion = 'none' | 'head' | 'chest' | 'abdomen' | 'pelvis' | 'legs';

export type VitalFocusKey =
  | 'heartRate'
  | 'bloodPressure'
  | 'spo2'
  | 'respiratoryRate'
  | 'bodyTemp'
  | 'bloodGlucose'
  | 'painScore';

export interface AssessmentVitals {
  systolicBp: number | null;
  diastolicBp: number | null;
  heartRate: number | null;
  spo2: number | null;
  respiratoryRate: number | null;
  bodyTemp: number | null;
  bloodGlucose: number | null;
  glucoseContext: GlucoseContext;
  painScore: number | null;
  painRegion: PainRegion;
  waistCm?: number | null;
  hipCm?: number | null;
  chestCm?: number | null;
}

export interface PatientAssessment {
  id: string;
  patientName: string;
  age: number;
  sex: PatientSex;
  heightCm: number;
  weightKg: number;
  bmi: number;
  vitals: AssessmentVitals;
  recordedAt: string;
  status: AssessmentStatus;
  operatorId?: string;
  source: AssessmentSource;
  clinicalNotes: string;
  anatomyConfig?: PatientAnatomyConfig | null;
}

export interface VitalEvaluationResult {
  status: 'low' | 'normal' | 'borderline' | 'critical' | 'unavailable';
  valueLabel: string;
  unit: string;
  referenceRange: string;
  contextLabel?: string;
  interpretation: string;
  caution?: string;
}
