export type NavTab =
  | 'home'
  | 'nurse'
  | 'records'
  | 'body3d'
  | 'organs'
  | 'treat'
  | 'cases'
  | 'insights'
  | 'settings'
  | 'services'
  | 'calories';

export type PatientSex = 'male' | 'female' | 'child';

export interface PatientProfile {
  name: string;
  age: number;
  sex: PatientSex;
  heightCm: number;
  weightKg: number;
  bodyFatPct: number | null;
  allergies: string[];
  conditions: string[];
}

export type BodyPose = 'standing' | 'sitting' | 'lying';

export type CameraPreset = 'front' | 'back' | 'left' | 'right' | 'top' | 'side' | 'internal';

export type LayerKey = 'skin' | 'muscle' | 'skeleton' | 'organs' | 'vascular';

export type VitalStatus = 'low' | 'normal' | 'borderline' | 'critical';

export type VitalKey =
  | 'heartRate'
  | 'spo2'
  | 'systolicBp'
  | 'diastolicBp'
  | 'hrv'
  | 'bloodSugar'
  | 'bodyTemp'
  | 'sleepHours'
  | 'steps'
  | 'urineOutput'
  | 'hearingDb';

export type OrganId =
  | 'brain'
  | 'heart'
  | 'lungs'
  | 'liver'
  | 'stomach'
  | 'kidney_L'
  | 'kidney_R'
  | 'ureter_L'
  | 'ureter_R'
  | 'bladder'
  | 'intestines'
  | 'spine'
  | 'skeleton'
  | 'skin'
  | 'knee_R';

export interface VitalRangeConfig {
  key: VitalKey;
  label: string;
  shortLabel: string;
  unit: string;
  side: 'left' | 'right';
  category: string;
  linkedOrgans: OrganId[];
  minInput: number;
  maxInput: number;
  step: number;
  defaultValue: number;
  lowThreshold: number;
  normalMin: number;
  normalMax: number;
  borderlineMax: number;
  criticalHighThreshold: number;
  description: string;
}

export interface OrganInfo {
  id: OrganId;
  name: string;
  system: string;
  functionSummary: string;
  linkedVitals: VitalKey[];
  layer: LayerKey;
}

export interface ModelVariantConfig {
  id: string;
  name: string;
  subtitle: string;
  glbUrl: string | null;
  scale: [number, number, number];
  heightCm: number;
  accentTint: string;
  proceduralProportions: {
    shoulderWidth: number;
    hipWidth: number;
    torsoHeight: number;
    headScale: number;
  };
}

export type MedicineRoute = 'oral' | 'IM' | 'IV' | 'subcutaneous' | 'inhaled';

export interface MedicineItem {
  id: string;
  name: string;
  genericClass: string;
  route: MedicineRoute;
  targetOrgan: OrganId;
  targetLabel: string;
  absorptionPath: string[];
  pathPoints: [number, number, number][];
  onsetMin: number;
  onsetMax: number;
  peakMin: number;
  durationMin: number;
  visualEffect: 'calm-pain' | 'reduce-fever' | 'calm-inflammation' | 'lower-bp' | 'stabilize-glucose' | 'open-airways';
  summary: string;
  vitalImpact: Partial<Record<VitalKey, number>>;
}

export interface MedicationDoseItem {
  id: string;
  medicineId: string;
  name: string;
  dosage: string;
  scheduledTime: string;
  status: 'active' | 'completed';
  reminderEnabled: boolean;
}

export interface CaseStage {
  day: number;
  title: string;
  description: string;
  organHighlight: OrganId[];
  painLevel: number;
  recoveryPercent: number;
  stoneProgress?: number;
}

export interface CaseTreatmentOption {
  id: string;
  label: string;
  description: string;
  recoveryBoost: number;
  painReduction: number;
}

export interface SpecialCaseData {
  id: string;
  title: string;
  category: string;
  severityBadge: string;
  summary: string;
  primaryOrgans: OrganId[];
  hotspotPosition: [number, number, number];
  isFlagship?: boolean;
  defaultParams?: {
    stoneSizeMm?: number;
    waterIntakeL?: number;
    medicationClass?: 'none' | 'painkiller' | 'alpha-blocker';
  };
  stages: CaseStage[];
  treatments: CaseTreatmentOption[];
  redFlags: string[];
  graphSeries: {
    day: string;
    withTreatmentRecovery: number;
    withoutTreatmentRecovery: number;
    withTreatmentPain: number;
    withoutTreatmentPain: number;
  }[];
  timelineDisclaimer: string;
}

export interface VitalHistoryPoint {
  day: string;
  value: number;
}
