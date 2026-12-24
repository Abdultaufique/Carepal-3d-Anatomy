import type { OrganPackId } from '../../components/ui/OrganInspectorCard';
import type { SpecialCaseData } from '../../types';
import asthma from './asthma.json';
import fractureHealing from './fracture-healing.json';
import hypertension from './hypertension.json';
import kidneyStone from './kidney-stone.json';
import migraine from './migraine.json';
import type2Diabetes from './type2-diabetes.json';

export interface CaseVisualMeta {
  targetMeshes: string[];
  organPack: OrganPackId;
  activeColor: string;
  calmColor: string;
}

export const CASE_VISUAL_META: Record<string, CaseVisualMeta> = {
  'kidney-stone': {
    targetMeshes: ['Kidney.r', 'Renal pelvis.r', 'Ureter.r', 'Urinary bladder', 'Urethra'],
    organPack: 'kidneys',
    activeColor: '#ef4444',
    calmColor: '#22c55e',
  },
  hypertension: {
    targetMeshes: ['Left ventricle', 'Right ventricle', 'Ascending aorta', 'Abdominal aorta', 'Kidney.r'],
    organPack: 'heart',
    activeColor: '#ef4444',
    calmColor: '#22c55e',
  },
  'type2-diabetes': {
    targetMeshes: ['Pancreas', 'Liver', 'Rectus femoris muscle.r'],
    organPack: 'pancreas',
    activeColor: '#f59e0b',
    calmColor: '#22c55e',
  },
  asthma: {
    targetMeshes: ['Trachea', 'Left main bronchus', 'Right main bronchus', 'Superior lobe of right lung', 'Superior lobe of left lung'],
    organPack: 'lungs',
    activeColor: '#f59e0b',
    calmColor: '#38bdf8',
  },
  migraine: {
    targetMeshes: ['Cingulate gyrus (Posteroventral part*).l', 'Cingulate gyrus (Posteroventral part*).r', 'Superior frontal gyrus.l'],
    organPack: 'brain',
    activeColor: '#ef4444',
    calmColor: '#22c55e',
  },
  'fracture-healing': {
    targetMeshes: ['Tibia.r', 'Fibula.r'],
    organPack: 'heart',
    activeColor: '#ef4444',
    calmColor: '#22c55e',
  },
  pneumonia: {
    targetMeshes: ['Inferior lobe of right lung', 'Middle lobe of right lung', 'Trachea'],
    organPack: 'lungs',
    activeColor: '#84cc16',
    calmColor: '#38bdf8',
  },
  uti: {
    targetMeshes: ['Urinary bladder', 'Urethra', 'Ureter.r'],
    organPack: 'bladder',
    activeColor: '#ef4444',
    calmColor: '#22c55e',
  },
  'gastric-ulcer': {
    targetMeshes: ['Stomach', 'Duodenum'],
    organPack: 'stomach',
    activeColor: '#ef4444',
    calmColor: '#22c55e',
  },
  anemia: {
    targetMeshes: ['Left ventricle', 'Liver', 'Spleen'],
    organPack: 'heart',
    activeColor: '#38bdf8',
    calmColor: '#22c55e',
  },
  arthritis: {
    targetMeshes: ['Patella.r', 'Femur.r', 'Tibia.r'],
    organPack: 'heart',
    activeColor: '#f97316',
    calmColor: '#22c55e',
  },
  angina: {
    targetMeshes: ['Anterior interventricular artery', 'Circumflex artery of heart', 'Left ventricle'],
    organPack: 'heart',
    activeColor: '#ef4444',
    calmColor: '#22c55e',
  },
  gerd: {
    targetMeshes: ['Oesophagus', 'Stomach'],
    organPack: 'stomach',
    activeColor: '#f97316',
    calmColor: '#22c55e',
  },
  appendicitis: {
    targetMeshes: ['Vermiform appendix', 'Ascending colon'],
    organPack: 'intestine',
    activeColor: '#ef4444',
    calmColor: '#22c55e',
  },
  thyroid: {
    targetMeshes: ['Thyroid gland'],
    organPack: 'thyroid',
    activeColor: '#f59e0b',
    calmColor: '#22c55e',
  },
};

function makeCaseTemplate(opts: {
  id: string;
  title: string;
  category: string;
  severityBadge: string;
  summary: string;
  primaryOrgans: SpecialCaseData['primaryOrgans'];
  redFlags: string[];
}): SpecialCaseData {
  return {
    id: opts.id,
    title: opts.title,
    category: opts.category,
    severityBadge: opts.severityBadge,
    summary: opts.summary,
    primaryOrgans: opts.primaryOrgans,
    hotspotPosition: [0, 1.15, 0],
    stages: [
      {
        day: 1,
        title: 'Problem Onset',
        description: `${opts.summary} Targeted Z-Anatomy structures highlight active tissue stress.`,
        organHighlight: opts.primaryOrgans,
        painLevel: 72,
        recoveryPercent: 15,
      },
      {
        day: 3,
        title: 'Treatment Response',
        description: 'Therapeutic pathway activates; tissue inflammation and physiological strain begin easing.',
        organHighlight: opts.primaryOrgans,
        painLevel: 42,
        recoveryPercent: 55,
      },
      {
        day: 7,
        title: 'Recovery & Baseline',
        description: 'Affected structures return toward calm baseline tone with guided follow-up care.',
        organHighlight: opts.primaryOrgans,
        painLevel: 12,
        recoveryPercent: 92,
      },
    ],
    treatments: [
      {
        id: 'standard-care',
        label: 'Guided Medical Care',
        description: 'Doctor-directed therapy + hydration/rest support.',
        recoveryBoost: 30,
        painReduction: 40,
      },
    ],
    redFlags: opts.redFlags,
    graphSeries: [
      { day: 'Day 1', withTreatmentRecovery: 15, withoutTreatmentRecovery: 10, withTreatmentPain: 72, withoutTreatmentPain: 75 },
      { day: 'Day 3', withTreatmentRecovery: 55, withoutTreatmentRecovery: 28, withTreatmentPain: 42, withoutTreatmentPain: 64 },
      { day: 'Day 7', withTreatmentRecovery: 92, withoutTreatmentRecovery: 48, withTreatmentPain: 12, withoutTreatmentPain: 52 },
    ],
    timelineDisclaimer: 'Educational simulation only — not medical advice or diagnosis.',
  };
}

export const SPECIAL_CASES: SpecialCaseData[] = [
  kidneyStone as SpecialCaseData,
  migraine as SpecialCaseData,
  hypertension as SpecialCaseData,
  type2Diabetes as SpecialCaseData,
  asthma as SpecialCaseData,
  fractureHealing as SpecialCaseData,
  makeCaseTemplate({
    id: 'pneumonia',
    title: 'Pneumonia (Right Lower Lobe)',
    category: 'Respiratory',
    severityBadge: 'Moderate',
    summary: 'Alveolar fluid and localized right-lung lobe inflammation clearing with antibiotic care.',
    primaryOrgans: ['lungs'],
    redFlags: ['Rapid breathing or low SpO2 < 92%', 'Persistent high fever or confusion'],
  }),
  makeCaseTemplate({
    id: 'uti',
    title: 'Urinary Tract Infection (UTI)',
    category: 'Renal',
    severityBadge: 'Common',
    summary: 'Bladder and urethral mucosal irritation resolving with targeted antibacterial therapy and fluids.',
    primaryOrgans: ['bladder'],
    redFlags: ['Flank pain with fever/chills', 'Visible blood in urine'],
  }),
  makeCaseTemplate({
    id: 'gastric-ulcer',
    title: 'Gastric Ulcer & Mucosal Healing',
    category: 'GI',
    severityBadge: 'Moderate',
    summary: 'Acid-related gastric lining erosion calming under PPI acid suppression.',
    primaryOrgans: ['stomach'],
    redFlags: ['Black tarry stools or vomiting blood', 'Sudden severe abdominal pain'],
  }),
  makeCaseTemplate({
    id: 'anemia',
    title: 'Iron-Deficiency Anemia',
    category: 'Cardio',
    severityBadge: 'Chronic',
    summary: 'Reduced hemoglobin oxygen delivery improving as iron stores replenish.',
    primaryOrgans: ['heart', 'liver'],
    redFlags: ['Chest pain or fainting', 'Shortness of breath at rest'],
  }),
  makeCaseTemplate({
    id: 'arthritis',
    title: 'Knee Osteoarthritis Flare',
    category: 'Ortho',
    severityBadge: 'Chronic',
    summary: 'Joint cartilage & patellofemoral inflammation settling with anti-inflammatory care.',
    primaryOrgans: ['knee_R'],
    redFlags: ['Hot red swollen joint with fever', 'Sudden inability to bear weight'],
  }),
  makeCaseTemplate({
    id: 'angina',
    title: 'Stable Angina (Coronary Flow)',
    category: 'Cardio',
    severityBadge: 'High Priority',
    summary: 'Coronary artery supply-demand mismatch easing with sublingual nitrate vasodilation.',
    primaryOrgans: ['heart'],
    redFlags: ['Chest pain lasting > 5 min at rest (call emergency services)', 'Sweating, jaw/arm radiation'],
  }),
  makeCaseTemplate({
    id: 'gerd',
    title: 'GERD / Acid Reflux',
    category: 'GI',
    severityBadge: 'Common',
    summary: 'Esophageal acid exposure subsiding with buffering and lifestyle posture.',
    primaryOrgans: ['stomach'],
    redFlags: ['Difficulty swallowing food', 'Unexplained weight loss'],
  }),
  makeCaseTemplate({
    id: 'appendicitis',
    title: 'Acute Appendicitis',
    category: 'GI',
    severityBadge: 'Urgent',
    summary: 'Vermiform appendix inflammation requiring prompt surgical evaluation.',
    primaryOrgans: ['intestines'],
    redFlags: ['Sharp right-lower abdominal pain with fever', 'Rebound tenderness or vomiting'],
  }),
  makeCaseTemplate({
    id: 'thyroid',
    title: 'Hypothyroidism Regulation',
    category: 'Endocrine',
    severityBadge: 'Chronic',
    summary: 'Gradual restoration of thyroid hormone balance and resting metabolic rate.',
    primaryOrgans: ['heart'],
    redFlags: ['Severe fatigue with cold intolerance', 'Neck swelling or hoarseness'],
  }),
];

export function getCaseById(id: string): SpecialCaseData | undefined {
  return SPECIAL_CASES.find((c) => c.id === id);
}
