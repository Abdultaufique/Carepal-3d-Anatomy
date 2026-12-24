import type { PatientSex } from '../types';
import type { EvaluatedMeshOverride } from '../utils/treatmentEngine';

export type MonitorVitalId =
  | 'systolicBp'
  | 'diastolicBp'
  | 'heartRate'
  | 'spo2'
  | 'respiratoryRate'
  | 'bodyTemp'
  | 'bloodGlucose'
  | 'painScore'
  | 'urineOutput';

export interface MonitorVitalConfig {
  id: MonitorVitalId;
  label: string;
  unit: string;
  sliderMin: number;
  sliderMax: number;
  step: number;
  refMin: number;
  refMax: number;
  defaultPreview: number;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  maleMeshes: string[];
  femaleMeshes: string[];
  note: string;
}

export const VITAL_MONITOR_CONFIGS: MonitorVitalConfig[] = [
  {
    id: 'systolicBp',
    label: 'Systolic Blood Pressure',
    unit: 'mmHg',
    sliderMin: 60,
    sliderMax: 240,
    step: 1,
    refMin: 90,
    refMax: 129,
    defaultPreview: 120,
    cameraPos: [0.22, 1.37, 0.78],
    cameraTarget: [0.01, 1.29, 0.01],
    maleMeshes: ['Left ventricle', 'Ascending aorta', 'Arch of aorta', 'Descending thoracic aorta'],
    femaleMeshes: ['heart', 'aorta', 'arteries_thorax'],
    note: 'Peak arterial pressure during ventricular contraction.',
  },
  {
    id: 'diastolicBp',
    label: 'Diastolic Blood Pressure',
    unit: 'mmHg',
    sliderMin: 35,
    sliderMax: 150,
    step: 1,
    refMin: 60,
    refMax: 84,
    defaultPreview: 80,
    cameraPos: [0.38, 1.32, 1.12],
    cameraTarget: [0, 1.2, 0],
    maleMeshes: ['Ascending aorta', 'Arch of aorta', 'Abdominal aorta', 'Common iliac artery.l', 'Common iliac artery.r'],
    femaleMeshes: ['aorta', 'arteries_thorax', 'arteries_abdomen'],
    note: 'Resting arterial pressure between heartbeats.',
  },
  {
    id: 'heartRate',
    label: 'Heart Rate',
    unit: 'bpm',
    sliderMin: 35,
    sliderMax: 190,
    step: 1,
    refMin: 60,
    refMax: 100,
    defaultPreview: 76,
    cameraPos: [0.22, 1.38, 0.72],
    cameraTarget: [0.02, 1.28, 0.01],
    maleMeshes: ['Left ventricle', 'Right ventricle', 'Left atrium', 'Right atrium'],
    femaleMeshes: ['heart', 'coronary_arteries'],
    note: 'Heartbeat frequency updates live in the main body.',
  },
  {
    id: 'spo2',
    label: 'Blood Oxygen (SpO2)',
    unit: '%',
    sliderMin: 70,
    sliderMax: 100,
    step: 1,
    refMin: 95,
    refMax: 100,
    defaultPreview: 98,
    cameraPos: [0.32, 1.4, 0.96],
    cameraTarget: [0, 1.3, 0],
    maleMeshes: [
      'Superior lobe of right lung',
      'Middle lobe of right lung',
      'Inferior lobe of right lung',
      'Superior lobe of left lung',
      'Inferior lobe of left lung',
      'Left ventricle',
    ],
    femaleMeshes: ['lung_r', 'lung_l', 'pulmonary_vessels', 'heart'],
    note: 'Highlights lungs and pulmonary circulation.',
  },
  {
    id: 'respiratoryRate',
    label: 'Respiratory Rate',
    unit: '/min',
    sliderMin: 6,
    sliderMax: 45,
    step: 1,
    refMin: 12,
    refMax: 20,
    defaultPreview: 16,
    cameraPos: [0.36, 1.38, 1.05],
    cameraTarget: [0, 1.28, 0],
    maleMeshes: [
      'Superior lobe of right lung',
      'Middle lobe of right lung',
      'Inferior lobe of right lung',
      'Superior lobe of left lung',
      'Inferior lobe of left lung',
      'Trachea',
    ],
    femaleMeshes: ['lung_r', 'lung_l', 'trachea', 'diaphragm'],
    note: 'Breathing expansion speed tracks the slider.',
  },
  {
    id: 'bodyTemp',
    label: 'Body Temperature',
    unit: '°C',
    sliderMin: 34,
    sliderMax: 42,
    step: 0.1,
    refMin: 36.1,
    refMax: 37.2,
    defaultPreview: 36.8,
    cameraPos: [0.42, 1.15, 2.25],
    cameraTarget: [0, 0.98, 0],
    maleMeshes: ['Left hemisphere of cerebrum', 'Right hemisphere of cerebrum'],
    femaleMeshes: ['brain'],
    note: 'Thermoregulation overview across body and brain.',
  },
  {
    id: 'bloodGlucose',
    label: 'Blood Glucose',
    unit: 'mg/dL',
    sliderMin: 40,
    sliderMax: 400,
    step: 1,
    refMin: 70,
    refMax: 140,
    defaultPreview: 98,
    cameraPos: [0.32, 1.18, 0.92],
    cameraTarget: [0, 1.09, 0.01],
    maleMeshes: ['Pancreas', 'Liver'],
    femaleMeshes: ['pancreas', 'liver'],
    note: 'Highlights pancreas and liver metabolic axis.',
  },
  {
    id: 'painScore',
    label: 'Pain Score',
    unit: '/10',
    sliderMin: 0,
    sliderMax: 10,
    step: 1,
    refMin: 0,
    refMax: 2,
    defaultPreview: 0,
    cameraPos: [0.36, 1.24, 1.25],
    cameraTarget: [0, 1.05, 0],
    maleMeshes: ['Left hemisphere of cerebrum', 'Right hemisphere of cerebrum'],
    femaleMeshes: ['brain'],
    note: 'Educational intensity overlay for entered pain score.',
  },
  {
    id: 'urineOutput',
    label: '24h Urine Output',
    unit: 'L/day',
    sliderMin: 0.1,
    sliderMax: 5.0,
    step: 0.1,
    refMin: 0.8,
    refMax: 2.0,
    defaultPreview: 1.5,
    cameraPos: [0.32, 1.06, 0.98],
    cameraTarget: [0, 0.98, -0.02],
    maleMeshes: ['Kidney.l', 'Kidney.r', 'Ureter.l', 'Ureter.r', 'Urinary bladder'],
    femaleMeshes: ['kidney_l', 'kidney_r', 'ureter_l', 'ureter_r', 'bladder'],
    note: 'Focuses on kidneys, ureters, and urinary bladder.',
  },
];

export interface MonitorVitalStatus {
  kind: 'low' | 'normal' | 'high';
  label: string;
  badgeClass: string;
  colorHex: string;
}

export function evaluateMonitorStatus(
  value: number,
  cfg: MonitorVitalConfig
): MonitorVitalStatus {
  if (cfg.id === 'painScore') {
    if (value <= 2) {
      return {
        kind: 'normal',
        label: 'Mild / Baseline',
        badgeClass: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
        colorHex: '#22C55E',
      };
    }
    if (value <= 6) {
      return {
        kind: 'high',
        label: 'Moderate',
        badgeClass: 'border-amber-400/35 bg-amber-500/15 text-amber-200',
        colorHex: '#F59E0B',
      };
    }
    return {
      kind: 'high',
      label: 'Severe',
      badgeClass: 'border-rose-400/40 bg-rose-500/20 text-rose-200',
      colorHex: '#EF4444',
    };
  }

  if (value < cfg.refMin) {
    return {
      kind: 'low',
      label: 'Below Ref',
      badgeClass: 'border-sky-400/35 bg-sky-500/15 text-sky-200',
      colorHex: '#38BDF8',
    };
  }
  if (value > cfg.refMax) {
    return {
      kind: 'high',
      label: 'Above Ref',
      badgeClass: 'border-amber-400/35 bg-amber-500/15 text-amber-200',
      colorHex: '#F59E0B',
    };
  }
  return {
    kind: 'normal',
    label: 'In Reference',
    badgeClass: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
    colorHex: '#22C55E',
  };
}

export function getMonitorHighlights(
  selectedId: MonitorVitalId | null,
  values: Record<MonitorVitalId, number>,
  sex: PatientSex | undefined
): { highlightMeshes: string[]; meshOverrides: Record<string, EvaluatedMeshOverride> } {
  if (!selectedId) {
    return { highlightMeshes: [], meshOverrides: {} };
  }
  const cfg = VITAL_MONITOR_CONFIGS.find((c) => c.id === selectedId);
  if (!cfg) return { highlightMeshes: [], meshOverrides: {} };

  const status = evaluateMonitorStatus(values[selectedId], cfg);
  const names = sex === 'female' ? cfg.femaleMeshes : cfg.maleMeshes;
  const dist =
    status.kind === 'normal'
      ? 0.42
      : status.kind === 'low'
        ? Math.min(0.95, 0.55 + Math.abs(cfg.refMin - values[selectedId]) / Math.max(1, cfg.refMin) * 1.6)
        : Math.min(0.98, 0.55 + Math.abs(values[selectedId] - cfg.refMax) / Math.max(1, cfg.refMax) * 1.6);

  const meshOverrides: Record<string, EvaluatedMeshOverride> = {};
  for (const name of names) {
    meshOverrides[name] = {
      emissive: status.colorHex,
      emissiveIntensity: dist,
    };
  }
  return { highlightMeshes: names, meshOverrides };
}
