import type { VitalKey } from './index';

export type AnchorRef =
  | 'mouth'
  | 'pharynx'
  | 'esophagus'
  | 'stomach'
  | 'smallIntestine'
  | 'colon'
  | 'liver'
  | 'pancreas'
  | 'heart'
  | 'lungs'
  | 'trachea'
  | 'brain'
  | 'kidney_r'
  | 'kidney_l'
  | 'ureter_r'
  | 'bladder'
  | 'urethra'
  | 'eye_l'
  | 'ear_r'
  | 'thyroid'
  | 'aorta'
  | 'deltoid_r'
  | 'knee_r'
  | 'full_body';

export type TreatmentRoute =
  | 'oral'
  | 'sublingual'
  | 'inhaler'
  | 'injection_im'
  | 'injection_iv'
  | 'subcut'
  | 'topical'
  | 'eye_drops'
  | 'nasal'
  | 'patch'
  | 'syrup';

export type MicroIllustrationId =
  | 'alveolus'
  | 'nephron'
  | 'synapse'
  | 'receptor'
  | 'villi'
  | 'erythrocyte'
  | 'plaque';

export type ShotActionType =
  | 'armRaise'
  | 'handToMouth'
  | 'openMouth'
  | 'swallow'
  | 'pillDissolve'
  | 'peristalsis'
  | 'injectNeedle'
  | 'inhaleMist'
  | 'eyeDrop'
  | 'nasalSpray'
  | 'applyGel'
  | 'sublingualDissolve'
  | 'energyWave';

export interface ShotAction {
  type: ShotActionType;
  site?: AnchorRef;
  at?: number; // 0..1 within shot
  over?: number;
}

export interface ShotEffect {
  /** Exact Z-Anatomy mesh name(s) from systems.json */
  meshes: string[];
  property: 'color' | 'emissive' | 'opacity' | 'scale' | 'pulseHz' | 'flow';
  from: string | number;
  to: string | number;
  at?: number; // 0..1 within shot
  over?: number;
}

export interface ParticleSpec {
  kind: 'medicine' | 'blood' | 'urine' | 'air' | 'acid' | 'glucose' | 'bacteria';
  path: AnchorRef[];
  color: string;
  count?: number;
  speed?: number;
}

export interface ShotHudChip {
  label: string;
  from: string;
  to: string;
}

export interface TreatmentShot {
  id: string;
  title: string;
  caption: string;
  captionHi?: string;
  durationSec: number;
  camera: {
    focus: AnchorRef | AnchorRef[];
    distance?: number;
    angle?: 'front' | 'side' | 'back' | 'top' | 'auto';
  };
  actions?: ShotAction[];
  effects?: ShotEffect[];
  particles?: ParticleSpec[];
  ghost?: {
    fadeOthersTo: number;
    keep: AnchorRef[];
  };
  hud?: {
    chips?: ShotHudChip[];
    vitalsDelta?: Partial<Record<VitalKey, number>>;
  };
  micro?: MicroIllustrationId;
}

export interface PrecautionClip {
  id: string;
  kind: 'do' | 'dont';
  title: string;
  summary: string;
  shot: TreatmentShot;
}

export interface TreatmentGraphPoint {
  label: string;
  progress: number;
  symptomScore: number; // 0..10
  reliefLevel: number; // 0..100
}

export interface TreatmentScript {
  id: string;
  title: string;
  category: string;
  problem: string;
  route: TreatmentRoute;
  isFlagship?: boolean;
  medicine: {
    name: string;
    class: string;
    mechanism: string;
    onsetMin: [number, number];
    peakMin: number;
    durationHr: [number, number];
    whatYouFeel: string;
    cautions: string[];
    seeDoctorIf: string[];
  };
  pathwayLabels: string[];
  shots: TreatmentShot[];
  graph: TreatmentGraphPoint[];
  precautions: PrecautionClip[];
}
