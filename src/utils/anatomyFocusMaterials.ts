import type { PatientSex } from '../types';
import type { ZSystemId } from '../stores/useExplorerStore';

export type AnatomyFocusMode =
  | 'none'
  | 'CARDIOVASCULAR_FOCUS'
  | 'DIASTOLIC_BP_FOCUS'
  | 'HEART_RATE_FOCUS'
  | 'SPO2_FOCUS'
  | 'RESPIRATORY_RATE_FOCUS'
  | 'TEMPERATURE_FOCUS'
  | 'GLUCOSE_FOCUS'
  | 'PAIN_FOCUS'
  | 'URINE_OUTPUT_FOCUS';

export type AnatomyFocusRole =
  | 'DEFAULT_FULL_BODY'
  | 'TARGET_ORGAN'
  | 'PULMONARY_CONTEXT'
  | 'LUNG_CONTEXT'
  | 'AIRWAY_CONTEXT'
  | 'SECONDARY_CONTEXT'
  | 'TRANSLUCENT_SKELETON'
  | 'GHOSTED_EXTERNAL_SKIN'
  | 'HIDDEN_NON_TARGET';

export interface FocusRoleStyle {
  visible: boolean;
  opacity: number;
  depthWrite: boolean;
  transparent: boolean;
}

export const FOCUS_ROLE_STYLES: Record<AnatomyFocusRole, FocusRoleStyle> = {
  DEFAULT_FULL_BODY: { visible: true, opacity: 1.0, depthWrite: true, transparent: false },
  TARGET_ORGAN: { visible: true, opacity: 1.0, depthWrite: true, transparent: false },
  PULMONARY_CONTEXT: { visible: true, opacity: 0.82, depthWrite: false, transparent: true },
  LUNG_CONTEXT: { visible: true, opacity: 0.2, depthWrite: false, transparent: true },
  AIRWAY_CONTEXT: { visible: true, opacity: 0.15, depthWrite: false, transparent: true },
  SECONDARY_CONTEXT: { visible: true, opacity: 0.2, depthWrite: false, transparent: true },
  TRANSLUCENT_SKELETON: { visible: true, opacity: 0.04, depthWrite: false, transparent: true },
  GHOSTED_EXTERNAL_SKIN: { visible: true, opacity: 0.03, depthWrite: false, transparent: true },
  HIDDEN_NON_TARGET: { visible: false, opacity: 0.0, depthWrite: false, transparent: true },
};

const TARGET_HEART_AORTA_RX =
  /left ventricle|right ventricle|left atrium|right atrium|^heart$|ascending aorta|arch of aorta|descending thoracic aorta|^aorta$|coronary|brachiocephalic|common carotid|subclavian|arteries_thorax/i;

const PULMONARY_VESSEL_RX =
  /pulmonary trunk|pulmonary arter|pulmonary vein|pulmonary_vessels|superior vena cava|vena_cava_superior/i;

const LUNG_RX = /lung/i;
const AIRWAY_RX = /trachea|bronch/i;
const DIAPHRAGM_RX = /diaphragm/i;
const BRAIN_NERVE_RX = /brain|cerebrum|cerebellum|brainstem|spinal cord|spinal_cord|nerve|cranial_nerves/i;
const GLUCOSE_TARGET_RX = /pancreas|liver/i;
const DIGESTIVE_CONTEXT_RX = /stomach|duodenum|jejunum|ileum|colon|small_intestine/i;
const URINARY_TARGET_RX = /kidney|renal|ureter|bladder|urethra/i;
const FEMALE_PELVIC_CONTEXT_RX = /uterus|ovary|fallopian|vagina/i;
const HEART_ONLY_RX = /left ventricle|right ventricle|left atrium|right atrium|^heart$|coronary/i;

const SECONDARY_THORAX_RX =
  /inferior vena cava|vena_cava_inferior|veins_thorax/i;

const NON_TARGET_ORGAN_RX =
  /liver|stomach|pancreas|spleen|kidney|ureter|bladder|urethra|colon|intestine|duodenum|jejunum|ileum|rectum|appendix|gallbladder|uterus|ovary|fallopian|vagina|breast|prostate|testis|epididymis|penis|seminal|adrenal|larynx|pharynx|tongue|thyroid|esophagus|oesophagus|salivary|pituitary|eye/i;

/**
 * Classifies any Male (Z-Anatomy) or Female (Open Anatomy 3D) mesh into its
 * visual isolation role when CARDIOVASCULAR_FOCUS is active.
 */
export function classifyMeshForCardiovascularFocus(
  meshName: string,
  systemId: ZSystemId,
  _sex?: PatientSex
): AnatomyFocusRole {
  if (systemId === 'skin') return 'GHOSTED_EXTERNAL_SKIN';
  if (systemId === 'skeleton') return 'TRANSLUCENT_SKELETON';
  if (systemId === 'muscles' || systemId === 'repro_male' || systemId === 'ear' || systemId === 'nervous') {
    return 'HIDDEN_NON_TARGET';
  }
  if (TARGET_HEART_AORTA_RX.test(meshName)) return 'TARGET_ORGAN';
  if (PULMONARY_VESSEL_RX.test(meshName)) return 'PULMONARY_CONTEXT';
  if (LUNG_RX.test(meshName)) return 'LUNG_CONTEXT';
  if (AIRWAY_RX.test(meshName)) return 'AIRWAY_CONTEXT';
  if (SECONDARY_THORAX_RX.test(meshName)) return 'SECONDARY_CONTEXT';
  if (NON_TARGET_ORGAN_RX.test(meshName)) return 'HIDDEN_NON_TARGET';
  if (systemId === 'vessels') return 'HIDDEN_NON_TARGET';
  return 'HIDDEN_NON_TARGET';
}

/**
 * Unified anatomical isolation classifier for all 9 CarePal vitals.
 * Reuses the exact same full-body scene and material tiers.
 */
export function classifyMeshForFocusMode(
  meshName: string,
  systemId: ZSystemId,
  mode: AnatomyFocusMode,
  sex?: PatientSex
): AnatomyFocusRole | null {
  if (mode === 'none') return null;
  if (mode === 'CARDIOVASCULAR_FOCUS' || mode === 'DIASTOLIC_BP_FOCUS') {
    return classifyMeshForCardiovascularFocus(meshName, systemId, sex);
  }
  if (mode === 'HEART_RATE_FOCUS') {
    if (systemId === 'skin') return 'GHOSTED_EXTERNAL_SKIN';
    if (systemId === 'skeleton') return 'TRANSLUCENT_SKELETON';
    if (HEART_ONLY_RX.test(meshName)) return 'TARGET_ORGAN';
    if (LUNG_RX.test(meshName)) return 'LUNG_CONTEXT';
    if (AIRWAY_RX.test(meshName)) return 'AIRWAY_CONTEXT';
    return 'HIDDEN_NON_TARGET';
  }
  if (mode === 'SPO2_FOCUS') {
    if (systemId === 'skin') return 'GHOSTED_EXTERNAL_SKIN';
    if (systemId === 'skeleton') return 'TRANSLUCENT_SKELETON';
    if (LUNG_RX.test(meshName) || PULMONARY_VESSEL_RX.test(meshName)) return 'TARGET_ORGAN';
    if (AIRWAY_RX.test(meshName)) return 'AIRWAY_CONTEXT';
    if (HEART_ONLY_RX.test(meshName)) return 'SECONDARY_CONTEXT';
    return 'HIDDEN_NON_TARGET';
  }
  if (mode === 'RESPIRATORY_RATE_FOCUS') {
    if (systemId === 'skin') return 'GHOSTED_EXTERNAL_SKIN';
    if (systemId === 'skeleton') return 'AIRWAY_CONTEXT';
    if (LUNG_RX.test(meshName) || AIRWAY_RX.test(meshName) || DIAPHRAGM_RX.test(meshName)) {
      return 'TARGET_ORGAN';
    }
    if (HEART_ONLY_RX.test(meshName)) return 'SECONDARY_CONTEXT';
    return 'HIDDEN_NON_TARGET';
  }
  if (mode === 'TEMPERATURE_FOCUS') {
    if (systemId === 'skin') return 'SECONDARY_CONTEXT';
    if (systemId === 'skeleton') return 'TRANSLUCENT_SKELETON';
    if (BRAIN_NERVE_RX.test(meshName)) return 'TARGET_ORGAN';
    if (systemId === 'vessels') return 'SECONDARY_CONTEXT';
    return 'HIDDEN_NON_TARGET';
  }
  if (mode === 'GLUCOSE_FOCUS') {
    if (systemId === 'skin') return 'GHOSTED_EXTERNAL_SKIN';
    if (systemId === 'skeleton') return 'TRANSLUCENT_SKELETON';
    if (GLUCOSE_TARGET_RX.test(meshName)) return 'TARGET_ORGAN';
    if (DIGESTIVE_CONTEXT_RX.test(meshName)) return 'SECONDARY_CONTEXT';
    return 'HIDDEN_NON_TARGET';
  }
  if (mode === 'PAIN_FOCUS') {
    if (systemId === 'skin') return 'TRANSLUCENT_SKELETON';
    if (systemId === 'skeleton') return 'AIRWAY_CONTEXT';
    if (systemId === 'nervous' || BRAIN_NERVE_RX.test(meshName)) return 'TARGET_ORGAN';
    return 'HIDDEN_NON_TARGET';
  }
  if (mode === 'URINE_OUTPUT_FOCUS') {
    if (systemId === 'skin') return 'GHOSTED_EXTERNAL_SKIN';
    if (systemId === 'skeleton') return 'TRANSLUCENT_SKELETON';
    if (URINARY_TARGET_RX.test(meshName)) return 'TARGET_ORGAN';
    if (sex === 'female' && FEMALE_PELVIC_CONTEXT_RX.test(meshName)) return 'SECONDARY_CONTEXT';
    return 'HIDDEN_NON_TARGET';
  }
  return null;
}

export interface HeartRateCycleMetrics {
  bpm: number;
  cycleDurationSec: number;
  cycleDurationMs: number;
  fillingTimePct: number;
  myocardialDemandPct: number;
  statusLabel: 'Bradycardia Range' | 'Baseline Range' | 'Tachycardia Range';
}

export function computeHeartRateCycleMetrics(bpm: number): HeartRateCycleMetrics {
  const clamped = Math.max(35, Math.min(190, bpm));
  const cycleDurationSec = Number((60 / clamped).toFixed(3));
  const cycleDurationMs = Math.round(cycleDurationSec * 1000);
  const fillingTimePct = Math.max(20, Math.min(100, Math.round(((cycleDurationMs - 260) / 1100) * 100)));
  const myocardialDemandPct = Math.max(15, Math.min(100, Math.round(((clamped - 35) / 155) * 100)));
  const statusLabel =
    clamped < 60
      ? 'Bradycardia Range'
      : clamped <= 100
        ? 'Baseline Range'
        : 'Tachycardia Range';
  return {
    bpm: clamped,
    cycleDurationSec,
    cycleDurationMs,
    fillingTimePct,
    myocardialDemandPct,
    statusLabel,
  };
}

export function describeVitalPhysiology(
  mode: AnatomyFocusMode,
  value: number,
  context?: string
): { headline: string; detail: string; indicatorLabel: string; indicatorPct: number } | null {
  if (mode === 'HEART_RATE_FOCUS') {
    const cycleMs = Math.round(60000 / Math.max(30, value));
    const fillingPct = Math.max(25, Math.min(100, Math.round((cycleMs - 280) / 7)));
    return {
      headline: value < 60 ? 'Slower Cardiac Cycle' : value > 100 ? 'Faster Cardiac Cycle' : 'Baseline Cardiac Cycle',
      detail:
        value > 100
          ? 'Higher bpm shortens diastolic ventricular filling time. Higher HR does not always equal higher cardiac output.'
          : value < 60
            ? 'Lower bpm increases time between beats and ventricular filling duration.'
            : 'Balanced contraction and diastolic filling cadence driven directly by the bpm slider.',
      indicatorLabel: `Cycle: ${cycleMs} ms • Est. Filling Reserve`,
      indicatorPct: fillingPct,
    };
  }
  if (mode === 'SPO2_FOCUS') {
    return {
      headline: value < 90 ? 'Low Oxygen Saturation' : value < 95 ? 'Borderline Saturation' : 'Normal Haemoglobin Saturation',
      detail:
        'SpO2 reflects estimated haemoglobin oxygen occupancy, not total tissue oxygen delivery. Lung geometry is unchanged.',
      indicatorLabel: 'Simulated Haemoglobin O₂ Occupancy',
      indicatorPct: Math.max(0, Math.min(100, Math.round(value))),
    };
  }
  if (mode === 'RESPIRATORY_RATE_FOCUS') {
    return {
      headline: value < 12 ? 'Slow Respiratory Frequency' : value > 20 ? 'Rapid Frequency (Tachypnoea)' : 'Baseline Breathing Frequency',
      detail:
        'Slider adjusts respiratory frequency only—breathing depth remains independent. Tachypnoea is distinct from hyperventilation.',
      indicatorLabel: 'Frequency Intensity',
      indicatorPct: Math.max(10, Math.min(100, Math.round(((value - 6) / 39) * 100))),
    };
  }
  if (mode === 'TEMPERATURE_FOCUS') {
    return {
      headline: value <= 35.5 ? 'Cool / Heat Conservation' : value >= 37.5 ? 'Elevated Temperature' : 'Normothermic Baseline',
      detail:
        value >= 37.5
          ? 'Fever involves a regulated hypothalamic set-point change (early fever may include shivering and vasoconstriction), distinct from environmental heat.'
          : value <= 35.5
            ? 'Educational peripheral vasoconstriction and heat-conservation pathway.'
            : 'Balanced hypothalamic thermoregulation and skin blood flow.',
      indicatorLabel: 'Thermal Response Index',
      indicatorPct: Math.max(5, Math.min(100, Math.round(((value - 34) / 8) * 100))),
    };
  }
  if (mode === 'GLUCOSE_FOCUS') {
    const ctx = context ? ` (${context})` : '';
    return {
      headline:
        value < 70
          ? `Lower Glucose${ctx} — Glucagon Pathway`
          : value > 140
            ? `Higher Glucose${ctx} — Insulin Pathway`
            : `Balanced Glucose${ctx}`,
      detail:
        value < 70
          ? 'Educational alpha-cell glucagon pathway: liver glycogen breakdown to maintain brain glucose availability.'
          : value > 140
            ? 'Educational beta-cell insulin pathway: liver glycogen storage and skeletal muscle uptake (assuming normal secretion).'
            : 'Balanced hepatic glucose release and peripheral uptake in this educational scenario.',
      indicatorLabel: 'Relative Glucose Level',
      indicatorPct: Math.max(5, Math.min(100, Math.round(((value - 40) / 360) * 100))),
    };
  }
  if (mode === 'PAIN_FOCUS') {
    return {
      headline: value <= 2 ? 'Mild / Baseline Pain' : value <= 6 ? 'Moderate Pain Intensity' : 'Severe Pain Intensity',
      detail:
        'Pain is subjective; a higher score does not necessarily indicate more physical organ damage. Recorded HR and BP remain unchanged.',
      indicatorLabel: 'Sensory Signal Overlay',
      indicatorPct: Math.max(0, Math.min(100, Math.round(value * 10))),
    };
  }
  if (mode === 'URINE_OUTPUT_FOCUS') {
    return {
      headline:
        value < 0.5
          ? 'Low Urine Output (Oliguria Advisory)'
          : value > 3.0
            ? 'High Urine Output (Polyuria Scenario)'
            : 'Baseline 24h Urine Output',
      detail:
        'Pathway: Kidneys → Ureters → Urinary Bladder → Urethra. Output depends on hydration, kidney function, and clinical context; one reading does not diagnose kidney disease.',
      indicatorLabel: 'Simulated Kidney→Bladder Flow',
      indicatorPct: Math.max(5, Math.min(100, Math.round((value / 4.0) * 100))),
    };
  }
  return null;
}

export interface SystolicWaveMetrics {
  systolicBp: number;
  diastolicBp: number;
  pulsePressure: number;
  peakAmplitude: number; // 0.35..1.65 (monotonic with systolicBp)
  afterloadLabel: 'Reduced' | 'Baseline' | 'Elevated' | 'High';
  accentColor: string;
  guidance: string;
}

/**
 * Educational systolic pressure-wave computation.
 * Strictly affects pulse-wave peak amplitude and afterload indicator;
 * never modifies heart rate or saved readings.
 */
export function computeSystolicPressureWave(
  systolicBp: number,
  diastolicBp: number
): SystolicWaveMetrics {
  const pulsePressure = Math.max(10, systolicBp - diastolicBp);
  const clamped = Math.max(60, Math.min(220, systolicBp));
  const peakAmplitude = Number((0.35 + ((clamped - 60) / 160) * 1.3).toFixed(3));

  if (systolicBp < 90) {
    return {
      systolicBp,
      diastolicBp,
      pulsePressure,
      peakAmplitude,
      afterloadLabel: 'Reduced',
      accentColor: '#38BDF8',
      guidance:
        'Lower systolic peak amplitude. Actual organ perfusion depends on overall haemodynamics and symptoms, not systolic pressure alone.',
    };
  }
  if (systolicBp < 130) {
    return {
      systolicBp,
      diastolicBp,
      pulsePressure,
      peakAmplitude,
      afterloadLabel: 'Baseline',
      accentColor: '#22C55E',
      guidance:
        'Baseline aortic pressure wave during ventricular ejection followed by elastic diastolic recoil.',
    };
  }
  if (systolicBp < 180) {
    return {
      systolicBp,
      diastolicBp,
      pulsePressure,
      peakAmplitude,
      afterloadLabel: 'Elevated',
      accentColor: '#F59E0B',
      guidance:
        'Higher systolic peak increases simulated aortic wall stress and left ventricular afterload without changing heart rate.',
    };
  }
  return {
    systolicBp,
    diastolicBp,
    pulsePressure,
    peakAmplitude,
    afterloadLabel: 'High',
    accentColor: '#EF4444',
    guidance:
      'Markedly elevated systolic peak. Readings >=180/120 mmHg warrant prompt clinical evaluation.',
  };
}

export interface DiastolicMetrics {
  systolicBp: number;
  diastolicBp: number;
  pulsePressure: number;
  systolicPeakLevel: number; // 0..1 driven ONLY by systolicBp
  diastolicTroughLevel: number; // 0..1 driven ONLY by diastolicBp
  coronaryPerfusionLevel: number; // 0.3..1.0 educational indicator during diastole
  coronaryPerfusionLabel: 'Reduced (Educational)' | 'Baseline' | 'Elevated Resistance';
  svrLabel: 'Low' | 'Baseline' | 'Elevated' | 'High';
  accentColor: string;
  guidance: string;
}

/**
 * Educational diastolic blood pressure metrics.
 * Keeps systolic peak and heart rate strictly independent.
 */
export function computeDiastolicPressureMetrics(
  systolicBp: number,
  diastolicBp: number
): DiastolicMetrics {
  const pulsePressure = Math.max(0, systolicBp - diastolicBp);
  const systolicPeakLevel = Number(
    Math.max(0.15, Math.min(1, (systolicBp - 60) / 160)).toFixed(3)
  );
  const diastolicTroughLevel = Number(
    Math.max(0.05, Math.min(0.95, (diastolicBp - 35) / 105)).toFixed(3)
  );
  const coronaryPerfusionLevel = Number(
    Math.max(0.3, Math.min(1, (diastolicBp - 30) / 55)).toFixed(3)
  );

  if (diastolicBp < 60) {
    return {
      systolicBp,
      diastolicBp,
      pulsePressure,
      systolicPeakLevel,
      diastolicTroughLevel,
      coronaryPerfusionLevel,
      coronaryPerfusionLabel: 'Reduced (Educational)',
      svrLabel: 'Low',
      accentColor: '#38BDF8',
      guidance:
        'Lower diastolic pressure reduces the simulated diastolic trough and coronary perfusion indicator. Low DBP alone does not diagnose coronary ischemia.',
    };
  }
  if (diastolicBp <= 84) {
    return {
      systolicBp,
      diastolicBp,
      pulsePressure,
      systolicPeakLevel,
      diastolicTroughLevel,
      coronaryPerfusionLevel,
      coronaryPerfusionLabel: 'Baseline',
      svrLabel: 'Baseline',
      accentColor: '#22C55E',
      guidance:
        'Diastolic pressure is the arterial pressure maintained while the ventricles relax and fill. Coronary blood flow occurs predominantly during diastole.',
    };
  }
  if (diastolicBp < 100) {
    return {
      systolicBp,
      diastolicBp,
      pulsePressure,
      systolicPeakLevel,
      diastolicTroughLevel,
      coronaryPerfusionLevel,
      coronaryPerfusionLabel: 'Elevated Resistance',
      svrLabel: 'Elevated',
      accentColor: '#F59E0B',
      guidance:
        'Elevated diastolic pressure reflects higher arterial pressure between beats and increased systemic vascular resistance.',
    };
  }
  return {
    systolicBp,
    diastolicBp,
    pulsePressure,
    systolicPeakLevel,
    diastolicTroughLevel,
    coronaryPerfusionLevel,
    coronaryPerfusionLabel: 'Elevated Resistance',
    svrLabel: 'High',
    accentColor: '#EF4444',
    guidance:
      'Markedly elevated diastolic pressure reflects high vascular resistance between beats. Persistent elevation warrants professional clinical evaluation.',
  };
}
