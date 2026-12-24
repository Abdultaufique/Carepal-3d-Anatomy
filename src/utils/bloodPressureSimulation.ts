import type { PatientSex } from '../types';
import type { EvaluatedMeshOverride } from './treatmentEngine';

export type BpSimulationMode = 'immediate' | 'long_term';
export type BpBand = 'low' | 'normal' | 'elevated' | 'severe_high';
export type BpOrganId =
  | 'heart'
  | 'brain'
  | 'aorta'
  | 'arteries'
  | 'kidney_r'
  | 'kidney_l'
  | 'cerebral_vessels';

export interface BpReferencePolicy {
  lowSystolicMax: number;
  lowDiastolicMax: number;
  elevatedSystolicMin: number;
  elevatedDiastolicMin: number;
  urgentSystolicMin: number;
  urgentDiastolicMin: number;
  sourceNote: string;
}

export const DEFAULT_BP_REFERENCE_POLICY: BpReferencePolicy = {
  lowSystolicMax: 90,
  lowDiastolicMax: 60,
  elevatedSystolicMin: 130,
  elevatedDiastolicMin: 85,
  urgentSystolicMin: 180,
  urgentDiastolicMin: 120,
  sourceNote:
    'Configurable adult educational reference inspired by NHLBI, Merck Manual, Mayo Clinic, and MoHFW India Hypertension FAQs. Not a diagnostic threshold.',
};

export const BP_MEDICAL_REFERENCES = [
  { label: 'NHLBI — Low Blood Pressure', url: 'https://www.nhlbi.nih.gov/health/low-blood-pressure' },
  { label: 'Merck Manual — Low Blood Pressure', url: 'https://www.merckmanuals.com/home/heart-and-blood-vessel-disorders/low-blood-pressure-and-shock/low-blood-pressure' },
  { label: 'Merck Manual — Hypertension', url: 'https://www.merckmanuals.com/professional/cardiovascular-disorders/hypertension/hypertension' },
  { label: 'Mayo Clinic — High Blood Pressure', url: 'https://www.mayoclinic.org/diseases-conditions/high-blood-pressure/symptoms-causes/syc-20373410' },
  { label: 'MoHFW India — Hypertension FAQs', url: 'https://ncdc.mohfw.gov.in/wp-content/uploads/2024/11/Hypertension-English-FAQs.pdf' },
];

export interface BpOrganSpec {
  id: BpOrganId;
  label: string;
  maleMeshes: string[];
  femaleMeshes: string[];
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  inspectMeshMale: string;
  inspectMeshFemale: string;
}

export const BP_ORGANS: BpOrganSpec[] = [
  {
    id: 'heart',
    label: 'Heart',
    maleMeshes: ['Left ventricle', 'Right ventricle', 'Left atrium', 'Right atrium'],
    femaleMeshes: ['heart', 'coronary_arteries'],
    cameraPos: [0.22, 1.38, 0.72],
    cameraTarget: [0.02, 1.28, 0.01],
    inspectMeshMale: 'Left ventricle',
    inspectMeshFemale: 'heart',
  },
  {
    id: 'brain',
    label: 'Brain',
    maleMeshes: ['Left hemisphere of cerebrum', 'Right hemisphere of cerebrum', 'Cerebellum'],
    femaleMeshes: ['brain', 'cerebellum', 'brainstem'],
    cameraPos: [0.24, 1.66, 0.72],
    cameraTarget: [0, 1.56, -0.01],
    inspectMeshMale: 'Left hemisphere of cerebrum',
    inspectMeshFemale: 'brain',
  },
  {
    id: 'aorta',
    label: 'Aorta',
    maleMeshes: ['Ascending aorta', 'Arch of aorta', 'Descending thoracic aorta', 'Abdominal aorta'],
    femaleMeshes: ['aorta'],
    cameraPos: [0.26, 1.32, 0.85],
    cameraTarget: [0, 1.22, -0.01],
    inspectMeshMale: 'Arch of aorta',
    inspectMeshFemale: 'aorta',
  },
  {
    id: 'arteries',
    label: 'Major Arteries',
    maleMeshes: ['Ascending aorta', 'Arch of aorta', 'Abdominal aorta', 'Common iliac artery.l', 'Common iliac artery.r'],
    femaleMeshes: ['aorta', 'arteries_thorax', 'arteries_abdomen', 'arteries_pelvis'],
    cameraPos: [0.42, 1.15, 1.45],
    cameraTarget: [0, 1.08, 0],
    inspectMeshMale: 'Abdominal aorta',
    inspectMeshFemale: 'arteries_thorax',
  },
  {
    id: 'kidney_r',
    label: 'Right Kidney',
    maleMeshes: ['Kidney.r', 'Renal artery.r'],
    femaleMeshes: ['kidney_r'],
    cameraPos: [-0.28, 1.16, 0.74],
    cameraTarget: [-0.05, 1.08, -0.02],
    inspectMeshMale: 'Kidney.r',
    inspectMeshFemale: 'kidney_r',
  },
  {
    id: 'kidney_l',
    label: 'Left Kidney',
    maleMeshes: ['Kidney.l', 'Renal artery.l'],
    femaleMeshes: ['kidney_l'],
    cameraPos: [0.28, 1.16, 0.74],
    cameraTarget: [0.05, 1.08, -0.02],
    inspectMeshMale: 'Kidney.l',
    inspectMeshFemale: 'kidney_l',
  },
  {
    id: 'cerebral_vessels',
    label: 'Cerebral Vessels',
    maleMeshes: ['Internal carotid artery.l', 'Internal carotid artery.r'],
    femaleMeshes: ['arteries_head', 'carotid_l', 'carotid_r'],
    cameraPos: [0.22, 1.62, 0.68],
    cameraTarget: [0, 1.50, 0],
    inspectMeshMale: 'Internal carotid artery.l',
    inspectMeshFemale: 'arteries_head',
  },
];

export interface BpSimulationResult {
  band: BpBand;
  statusLabel: string;
  badgeClass: string;
  summary: string;
  pulseAmplitude: number; // 0.35..1.45 relative waveform height
  pulsePressure: number;
  meanArterialPressure: number;
  simulatedHrCompensationNote: string;
  urgentWarning: string | null;
  highlightMeshes: string[];
  meshOverrides: Record<string, EvaluatedMeshOverride>;
  organNotes: Record<BpOrganId, { immediate: string; longTerm: string }>;
}

export function classifyBloodPressure(
  systolic: number,
  diastolic: number,
  policy: BpReferencePolicy = DEFAULT_BP_REFERENCE_POLICY
): BpBand {
  if (systolic >= policy.urgentSystolicMin || diastolic >= policy.urgentDiastolicMin) {
    return 'severe_high';
  }
  if (systolic < policy.lowSystolicMax || diastolic < policy.lowDiastolicMax) {
    return 'low';
  }
  if (systolic >= policy.elevatedSystolicMin || diastolic >= policy.elevatedDiastolicMin) {
    return 'elevated';
  }
  return 'normal';
}

export function evaluateBpSimulation(
  systolic: number,
  diastolic: number,
  mode: BpSimulationMode,
  sex: PatientSex | undefined,
  selectedOrgan: BpOrganId | null = null,
  policy: BpReferencePolicy = DEFAULT_BP_REFERENCE_POLICY
): BpSimulationResult {
  const band = classifyBloodPressure(systolic, diastolic, policy);
  const pulsePressure = Math.max(10, systolic - diastolic);
  const map = Math.round(diastolic + pulsePressure / 3);
  const isFemale = sex === 'female';

  const statusMeta: Record<BpBand, { label: string; badge: string; summary: string; amp: number; hrNote: string; urgent: string | null }> = {
    normal: {
      label: 'Normal / Reference Blood Pressure',
      badge: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
      summary:
        'Blood pressure is within the selected educational reference range. The simulation shows balanced baseline circulation.',
      amp: 0.82,
      hrNote: 'Simulated resting baseline. Your actual recorded heart rate is never modified automatically.',
      urgent: null,
    },
    low: {
      label: 'Low BP / Hypotension',
      badge: 'border-sky-400/35 bg-sky-500/15 text-sky-200',
      summary:
        'Some healthy people naturally have readings below 90/60 mmHg without symptoms. Significantly reduced pressure can compromise blood supply to the brain, kidneys, and peripheral tissues.',
      amp: 0.45,
      hrNote:
        'Compensatory response (educational only): the heart may beat faster to help maintain pressure. This does NOT change your actual recorded heart rate.',
      urgent:
        systolic < 80 || diastolic < 50
          ? 'Severe low reading entered: if accompanied by dizziness, confusion, chest pain, or fainting, seek urgent medical evaluation.'
          : null,
    },
    elevated: {
      label: 'High BP / Elevated Pressure',
      badge: 'border-amber-400/35 bg-amber-500/15 text-amber-200',
      summary:
        mode === 'immediate'
          ? 'A single elevated reading reflects increased arterial pressure and cardiac pumping resistance (afterload), not a confirmed hypertension diagnosis.'
          : 'Long-Term Effects (educational scenario only): sustained uncontrolled hypertension can stress arterial walls, the left ventricle, kidneys, brain, and retinal vessels over time.',
      amp: 1.18,
      hrNote:
        'Increased afterload raises left ventricular workload without altering your recorded heart rate measurement.',
      urgent: null,
    },
    severe_high: {
      label: 'Very High BP — Urgent Evaluation Advisory',
      badge: 'border-rose-400/40 bg-rose-500/20 text-rose-200',
      summary:
        mode === 'immediate'
          ? 'Entered values show markedly elevated arterial pressure and left ventricular wall stress. A single reading still requires professional confirmation.'
          : 'Long-Term Effects (educational scenario only): prolonged severe hypertension substantially increases cardiovascular, renal, and cerebrovascular risk.',
      amp: 1.4,
      hrNote:
        'Markedly elevated afterload increases simulated cardiac workload. Actual recorded heart rate remains unchanged.',
      urgent:
        'Readings at or above 180/120 mmHg warrant prompt professional medical evaluation—especially if accompanied by chest pain, shortness of breath, vision changes, or neurological symptoms.',
    },
  };

  const meta = statusMeta[band];
  const colorByBand: Record<BpBand, { primary: string; secondary: string; intensity: number }> = {
    normal: { primary: '#22C55E', secondary: '#38BDF8', intensity: 0.16 },
    low: { primary: '#38BDF8', secondary: '#60A5FA', intensity: 0.62 },
    elevated: { primary: '#F59E0B', secondary: '#FB7185', intensity: 0.68 },
    severe_high: { primary: '#EF4444', secondary: '#F97316', intensity: 0.9 },
  };

  const palette = colorByBand[band];
  const highlightMeshes: string[] = [];
  const meshOverrides: Record<string, EvaluatedMeshOverride> = {};

  for (const org of BP_ORGANS) {
    const names = isFemale ? org.femaleMeshes : org.maleMeshes;
    const isFocused = selectedOrgan === org.id;
    const shouldHighlight = band !== 'normal' || isFocused;
    if (shouldHighlight) {
      for (const n of names) {
        highlightMeshes.push(n);
        meshOverrides[n] = {
          emissive:
            org.id === 'brain' || org.id === 'cerebral_vessels'
              ? band === 'low'
                ? '#38BDF8'
                : mode === 'long_term' && (band === 'elevated' || band === 'severe_high')
                  ? '#F43F5E'
                  : palette.secondary
              : palette.primary,
          emissiveIntensity: isFocused
            ? Math.min(1, palette.intensity + 0.25)
            : mode === 'long_term' && band !== 'normal'
              ? Math.min(0.95, palette.intensity + 0.12)
              : palette.intensity,
        };
      }
    }
  }

  const organNotes: Record<BpOrganId, { immediate: string; longTerm: string }> = {
    heart: {
      immediate:
        band === 'low'
          ? 'The heart may compensate by beating faster and contracting more strongly to help maintain blood flow (separate from your recorded HR).'
          : band === 'normal'
            ? 'Balanced cardiac pumping and baseline ventricular workload.'
            : 'Higher arterial resistance (afterload) increases left ventricular pumping workload without instantly enlarging the heart wall.',
      longTerm:
        band === 'low'
          ? 'Prolonged significant hypotension can strain organ perfusion and trigger ongoing compensatory demand.'
          : 'Sustained uncontrolled high blood pressure can lead to left ventricular wall thickening (hypertrophy) over years.',
    },
    brain: {
      immediate:
        band === 'low'
          ? 'Significantly reduced blood pressure can compromise blood supply to the brain and may cause dizziness, blurred vision, or fainting.'
          : band === 'normal'
            ? 'Cerebral perfusion remains steady within the reference range.'
            : 'Autoregulation helps protect cerebral blood flow during temporary pressure spikes.',
      longTerm:
        band === 'low'
          ? 'Repeated severe hypotensive episodes increase fall and transient cerebral hypoperfusion risk.'
          : 'Persistent high blood pressure damages cerebral small vessels and raises stroke risk over time.',
    },
    aorta: {
      immediate:
        band === 'low'
          ? 'Reduced aortic pulse-wave amplitude reflects lower systemic arterial pressure.'
          : band === 'normal'
            ? 'Elastic aortic recoil maintains smooth baseline pulse pressure.'
            : 'Increased arterial pressure elevates aortic wall stress during each systolic beat.',
      longTerm:
        'Long-standing elevated pressure contributes to aortic stiffening and reduced arterial elasticity.',
    },
    arteries: {
      immediate:
        band === 'low'
          ? 'Peripheral vasoconstriction may occur to redirect blood toward vital organs.'
          : band === 'normal'
            ? 'Normal vascular tone and balanced arterial flow.'
            : 'Higher systemic pressure raises mechanical stress across major arterial walls.',
      longTerm:
        'Sustained hypertension promotes arterial wall remodeling and narrowing of small resistance vessels.',
    },
    kidney_r: {
      immediate:
        band === 'low'
          ? 'Significant renal hypoperfusion can reduce filtration and urine production (actual recorded urine output is never altered).'
          : band === 'normal'
            ? 'Balanced right renal perfusion supporting filtration.'
            : 'Increased arterial pressure increases stress on glomerular capillaries.',
      longTerm:
        'Persistently elevated blood pressure can damage small blood vessels supplying the right kidney and affect filtering function.',
    },
    kidney_l: {
      immediate:
        band === 'low'
          ? 'Significant renal hypoperfusion can reduce filtration and urine production (actual recorded urine output is never altered).'
          : band === 'normal'
            ? 'Balanced left renal perfusion supporting filtration.'
            : 'Increased arterial pressure increases stress on glomerular capillaries.',
      longTerm:
        'Persistently elevated blood pressure can damage small blood vessels supplying the left kidney and affect filtering function.',
    },
    cerebral_vessels: {
      immediate:
        band === 'low'
          ? 'Lower pressure across cerebral vessels can reduce perfusion reserve when standing up.'
          : band === 'normal'
            ? 'Steady cerebral and retinal vascular pressure.'
            : 'Elevated pressure increases pulsatile stress on cerebral and retinal vessels.',
      longTerm:
        'Chronic uncontrolled hypertension increases risk of cerebrovascular injury and hypertensive retinal vascular changes.',
    },
  };

  return {
    band,
    statusLabel: meta.label,
    badgeClass: meta.badge,
    summary: meta.summary,
    pulseAmplitude: meta.amp,
    pulsePressure,
    meanArterialPressure: map,
    simulatedHrCompensationNote: meta.hrNote,
    urgentWarning: meta.urgent,
    highlightMeshes,
    meshOverrides,
    organNotes,
  };
}
