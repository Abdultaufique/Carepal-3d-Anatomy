import type { VitalKey, VitalStatus } from '../types';
import { getOrganMetaCenter } from '../utils/anatomyAnchors';
import { evaluateVitalStatus, getVitalConfig, STATUS_COLORS } from '../utils/vitalsEvaluator';

function focusFromCenter(
  center: [number, number, number],
  offset: [number, number, number]
): { pos: [number, number, number]; target: [number, number, number] } {
  return {
    target: [center[0], center[1], center[2]],
    pos: [
      Number((center[0] + offset[0]).toFixed(3)),
      Number((center[1] + offset[1]).toFixed(3)),
      Number((center[2] + offset[2]).toFixed(3)),
    ],
  };
}

const HEART_C = getOrganMetaCenter('heart');
const LUNGS_C = getOrganMetaCenter('lungs');
const BRAIN_C = getOrganMetaCenter('brain');
const PANCREAS_C = getOrganMetaCenter('pancreas');
const KIDNEYS_C = getOrganMetaCenter('kidneys');

export interface BodyEffectSpec {
  metric: VitalKey;
  label: string;
  /** Exact Z-Anatomy mesh names from public/models/systems.json */
  organMeshNames: string[];
  emissiveIntensityByStatus: Record<VitalStatus, number>;
  pulseHzBase: number;
  particleSpeedMultiplier: number;
  cameraFocus: {
    pos: [number, number, number];
    target: [number, number, number];
  };
}

export const EFFECTS_MAP: Partial<Record<VitalKey, BodyEffectSpec>> = {
  heartRate: {
    metric: 'heartRate',
    label: 'Heart Rate',
    organMeshNames: ['Left ventricle', 'Right ventricle', 'Left atrium', 'Right atrium'],
    emissiveIntensityByStatus: { low: 0.55, normal: 0.25, borderline: 0.65, critical: 1.05 },
    pulseHzBase: 1.2,
    particleSpeedMultiplier: 1.0,
    cameraFocus: focusFromCenter(HEART_C, [0.32, 0.04, 0.65]),
  },
  hrv: {
    metric: 'hrv',
    label: 'HRV',
    organMeshNames: ['Left ventricle', 'Right ventricle'],
    emissiveIntensityByStatus: { low: 0.65, normal: 0.2, borderline: 0.5, critical: 0.85 },
    pulseHzBase: 1.0,
    particleSpeedMultiplier: 1.0,
    cameraFocus: focusFromCenter(HEART_C, [0.32, 0.04, 0.65]),
  },
  systolicBp: {
    metric: 'systolicBp',
    label: 'Blood Pressure',
    organMeshNames: ['Ascending aorta', 'Aortic arch', 'Thoracic aorta', 'Abdominal aorta', 'Left ventricle'],
    emissiveIntensityByStatus: { low: 0.55, normal: 0.22, borderline: 0.7, critical: 1.1 },
    pulseHzBase: 1.5,
    particleSpeedMultiplier: 1.35,
    cameraFocus: focusFromCenter([0, (HEART_C[1] + KIDNEYS_C[1]) / 2, 0], [0.55, 0.06, 1.2]),
  },
  diastolicBp: {
    metric: 'diastolicBp',
    label: 'Diastolic BP',
    organMeshNames: ['Ascending aorta', 'Aortic arch', 'Thoracic aorta', 'Abdominal aorta', 'Left ventricle'],
    emissiveIntensityByStatus: { low: 0.48, normal: 0.2, borderline: 0.65, critical: 0.95 },
    pulseHzBase: 1.3,
    particleSpeedMultiplier: 1.2,
    cameraFocus: focusFromCenter([0, (HEART_C[1] + KIDNEYS_C[1]) / 2, 0], [0.55, 0.06, 1.2]),
  },
  spo2: {
    metric: 'spo2',
    label: 'Blood Oxygen (SpO2)',
    organMeshNames: [
      'Superior lobe of right lung',
      'Middle lobe of right lung',
      'Inferior lobe of right lung',
      'Superior lobe of left lung',
      'Inferior lobe of left lung',
      'Trachea',
      'Left main bronchus',
      'Right main bronchus',
      'Pulmonary trunk',
      'Bifurcation of pulmonary trunk',
    ],
    emissiveIntensityByStatus: { low: 0.95, normal: 0.18, borderline: 0.6, critical: 1.05 },
    pulseHzBase: 0.5,
    particleSpeedMultiplier: 0.9,
    cameraFocus: focusFromCenter(LUNGS_C, [0.42, 0.04, 0.85]),
  },
  bodyTemp: {
    metric: 'bodyTemp',
    label: 'Body Temperature',
    organMeshNames: ['Skin', 'Hypothalamus'],
    emissiveIntensityByStatus: { low: 0.45, normal: 0.12, borderline: 0.55, critical: 0.95 },
    pulseHzBase: 0.8,
    particleSpeedMultiplier: 1.0,
    cameraFocus: { pos: [0.55, 1.0, 2.35], target: [0, 0.86, 0] },
  },
  bloodSugar: {
    metric: 'bloodSugar',
    label: 'Blood Sugar',
    organMeshNames: ['Pancreas', 'Liver', 'Rectus femoris muscle.r', 'Rectus femoris muscle.l'],
    emissiveIntensityByStatus: { low: 0.75, normal: 0.2, borderline: 0.65, critical: 1.05 },
    pulseHzBase: 0.9,
    particleSpeedMultiplier: 1.15,
    cameraFocus: focusFromCenter(PANCREAS_C, [0.42, 0.04, 0.82]),
  },
  urineOutput: {
    metric: 'urineOutput',
    label: 'Urine Output',
    organMeshNames: ['Kidney.l', 'Kidney.r', 'Ureter.l', 'Ureter.r', 'Urinary bladder'],
    emissiveIntensityByStatus: { low: 0.75, normal: 0.22, borderline: 0.6, critical: 0.95 },
    pulseHzBase: 0.6,
    particleSpeedMultiplier: 1.1,
    cameraFocus: focusFromCenter(KIDNEYS_C, [0.42, 0.04, 0.88]),
  },
  hearingDb: {
    metric: 'hearingDb',
    label: 'Audio / Hearing',
    organMeshNames: ['Cochlea.l', 'Cochlea.r', 'Tympanic membrane.l', 'Tympanic membrane.r'],
    emissiveIntensityByStatus: { low: 0.2, normal: 0.2, borderline: 0.65, critical: 1.05 },
    pulseHzBase: 2.0,
    particleSpeedMultiplier: 1.4,
    cameraFocus: focusFromCenter([BRAIN_C[0] + 0.05, BRAIN_C[1] - 0.02, BRAIN_C[2]], [0.28, 0.02, 0.28]),
  },
  sleepHours: {
    metric: 'sleepHours',
    label: 'Sleep',
    organMeshNames: ['Cingulate gyrus (Posteroventral part*).l', 'Cingulate gyrus (Posteroventral part*).r'],
    emissiveIntensityByStatus: { low: 0.85, normal: 0.25, borderline: 0.55, critical: 0.9 },
    pulseHzBase: 0.4,
    particleSpeedMultiplier: 0.6,
    cameraFocus: { pos: [1.75, 1.25, 1.3], target: [0, 0.5, 0] },
  },
  steps: {
    metric: 'steps',
    label: 'Activity / Steps',
    organMeshNames: [
      'Rectus femoris muscle.l',
      'Rectus femoris muscle.r',
      'Vastus lateralis muscle.l',
      'Vastus lateralis muscle.r',
      'Vastus medialis muscle.l',
      'Vastus medialis muscle.r',
      'Long head of biceps femoris.l',
      'Long head of biceps femoris.r',
      'Semitendinosus muscle.l',
      'Semitendinosus muscle.r',
      'Gluteus maximus muscle.l',
      'Gluteus maximus muscle.r',
      'Gluteus medius muscle.l',
      'Gluteus medius muscle.r',
      'Lateral head of gastrocnemius.l',
      'Lateral head of gastrocnemius.r',
      'Medial head of gastrocnemius.l',
      'Medial head of gastrocnemius.r',
      'Soleus muscle.l',
      'Soleus muscle.r',
      'Hip bone.l',
      'Hip bone.r',
      'Femur.l',
      'Femur.r',
      'Patella.l',
      'Patella.r',
      'Tibia.l',
      'Tibia.r',
      'Talus.l',
      'Talus.r',
      'Calcaneus.l',
      'Calcaneus.r',
    ],
    emissiveIntensityByStatus: { low: 0.14, normal: 0.24, borderline: 0.28, critical: 0.34 },
    pulseHzBase: 1.4,
    particleSpeedMultiplier: 1.0,
    cameraFocus: { pos: [0.65, 0.72, 1.85], target: [0, 0.56, 0] },
  },
};

export interface MeshEffectOutput {
  colorHex: string;
  emissiveIntensity: number;
  status: VitalStatus;
  label: string;
}

export function computeMeshEffects(
  vitals: Record<VitalKey, number>,
  activeCategory?: string | null,
  selectedVitalKey?: VitalKey | null
): {
  perMesh: Record<string, MeshEffectOutput>;
  legendItems: { key: VitalKey; text: string; colorHex: string; status: VitalStatus }[];
} {
  const perMesh: Record<string, MeshEffectOutput> = {};
  const legendItems: { key: VitalKey; text: string; colorHex: string; status: VitalStatus }[] = [];

  const entries =
    selectedVitalKey && EFFECTS_MAP[selectedVitalKey]
      ? [[selectedVitalKey, EFFECTS_MAP[selectedVitalKey]] as const]
      : Object.entries(EFFECTS_MAP);

  for (const [k, spec] of entries) {
    if (!spec) continue;
    const key = k as VitalKey;
    const cfg = getVitalConfig(key);
    const val = vitals[key];
    const status = evaluateVitalStatus(val, cfg);
    const colorHex = STATUS_COLORS[status].hex;
    const emissiveIntensity = spec.emissiveIntensityByStatus[status];

    if (!activeCategory || cfg.category === activeCategory) {
      legendItems.push({
        key,
        text: `${spec.label}: ${val} ${cfg.unit} — ${STATUS_COLORS[status].label}`,
        colorHex,
        status,
      });
    }

    for (const meshName of spec.organMeshNames) {
      const existing = perMesh[meshName];
      const priority: Record<VitalStatus, number> = {
        normal: 0,
        low: 1,
        borderline: 2,
        critical: 3,
      };
      if (!existing || priority[status] >= priority[existing.status]) {
        perMesh[meshName] = {
          colorHex,
          emissiveIntensity,
          status,
          label: `${spec.label} (${STATUS_COLORS[status].label})`,
        };
      }
    }
  }

  return { perMesh, legendItems };
}

export function getWhatYouHearLabel(db: number): string {
  if (db < 40) return 'Whisper / Quiet Room';
  if (db < 70) return 'Normal Conversation';
  if (db < 85) return 'Busy City Traffic';
  return 'Loud Concert / Power Tools';
}
