import bmiImpactRaw from '../data/bmiImpact.json';
import type { EvaluatedMeshOverride } from './treatmentEngine';

export type BmiBandId = 'underweight' | 'normal' | 'overweight' | 'obese';
export type BmiCategoryId =
  | 'heart_vessels'
  | 'metabolism_hormones'
  | 'lungs_digestion'
  | 'bones_joints_kidneys'
  | 'skin_temperature';

export interface BmiSourceEntry {
  name: string;
  note: string;
}

export interface BmiBandMeta {
  id: BmiBandId;
  label: string;
  range: string;
  color: string;
}

export interface BmiVisualSpec {
  focus: string[];
  high: string;
  low: string;
  camera: string;
}

export interface BmiCategory {
  id: BmiCategoryId;
  title: string;
  icon: 'heart' | 'flame' | 'wind' | 'bone' | 'thermometer';
  high: string;
  low: string;
  visual: BmiVisualSpec;
}

export interface BmiImpactData {
  version: number;
  title: string;
  disclaimer: string;
  sources_to_verify: BmiSourceEntry[];
  bands: BmiBandMeta[];
  cutoff_note: string;
  categories: BmiCategory[];
  wording_rules: string[];
}

export const BMI_IMPACT_DATA = bmiImpactRaw as BmiImpactData;

export interface BmiClassification {
  adultOnlyGated: boolean;
  band: BmiBandMeta | null;
  bands: BmiBandMeta[];
  gateMessage: string | null;
}

export function getBmiBands(asianCutoffs: boolean): BmiBandMeta[] {
  if (!asianCutoffs) {
    return BMI_IMPACT_DATA.bands;
  }
  return [
    { id: 'underweight', label: 'Low BMI', range: '< 18.5', color: '#3b82f6' },
    { id: 'normal', label: 'Typical range', range: '18.5 - 22.9', color: '#22c55e' },
    { id: 'overweight', label: 'Higher BMI', range: '23 - 24.9', color: '#f59e0b' },
    { id: 'obese', label: 'High BMI', range: '>= 25', color: '#ef4444' },
  ];
}

export function classifyBmiBand(
  bmi: number,
  options: { asianCutoffs?: boolean; ageYears?: number; pregnant?: boolean } = {}
): BmiClassification {
  const { asianCutoffs = false, ageYears = 35, pregnant = false } = options;
  const bands = getBmiBands(asianCutoffs);

  if (pregnant || (Number.isFinite(ageYears) && ageYears < 18)) {
    return {
      adultOnlyGated: true,
      band: null,
      bands,
      gateMessage: 'BMI categories apply to adults',
    };
  }

  let bandId: BmiBandId = 'normal';
  if (asianCutoffs) {
    if (bmi < 18.5) bandId = 'underweight';
    else if (bmi < 23.0) bandId = 'normal';
    else if (bmi < 25.0) bandId = 'overweight';
    else bandId = 'obese';
  } else {
    if (bmi < 18.5) bandId = 'underweight';
    else if (bmi < 25.0) bandId = 'normal';
    else if (bmi < 30.0) bandId = 'overweight';
    else bandId = 'obese';
  }

  return {
    adultOnlyGated: false,
    band: bands.find((b) => b.id === bandId) ?? bands[1],
    bands,
    gateMessage: null,
  };
}

export interface BmiCategoryI18n {
  titleHi: string;
  highHi: string;
  lowHi: string;
  whatThisMeansEn: string;
  whatThisMeansHi: string;
  associatedWithEn: string[];
  associatedWithHi: string[];
}

export const BMI_I18N: Record<BmiCategoryId, BmiCategoryI18n> = {
  heart_vessels: {
    titleHi: 'हृदय और रक्त वाहिकाएँ',
    highHi: 'उच्च बीएमआई में हृदय को अधिक मेहनत करनी पड़ती है और यह उच्च रक्तचाप व रक्त वसा (कोलेस्ट्रॉल/ट्राइग्लिसराइड) से जुड़ा हो सकता है।',
    lowHi: 'बहुत कम बीएमआई में शरीर के भंडार कम हो सकते हैं, जिससे बीमारी या पानी की कमी में हृदय पर अतिरिक्त दबाव पड़ सकता है।',
    whatThisMeansEn: 'Body weight is linked with how hard the heart pumps and how arteries carry blood.',
    whatThisMeansHi: 'शरीर का वजन हृदय के पंप करने और धमनियों के रक्त प्रवाह से जुड़ा होता है।',
    associatedWithEn: ['Blood pressure', 'Blood lipids (LDL/TG)', 'Circulation load'],
    associatedWithHi: ['रक्तचाप', 'रक्त वसा', 'रक्त संचार दबाव'],
  },
  metabolism_hormones: {
    titleHi: 'चयापचय और हार्मोन',
    highHi: 'कमर के आसपास अतिरिक्त चर्बी होने पर शरीर इंसुलिन पर कम प्रतिक्रिया दे सकता है, जो टाइप 2 मधुमेह के जोखिम से जुड़ा है।',
    lowHi: 'बहुत कम बीएमआई हार्मोन संतुलन को प्रभावित कर सकता है और पोषक तत्वों की कमी से जुड़ा हो सकता है।',
    whatThisMeansEn: 'Central body fat tends to reduce insulin sensitivity, while very low reserves can affect hormone balance.',
    whatThisMeansHi: 'पेट के आसपास की चर्बी इंसुलिन संवेदनशीलता को कम कर सकती है, जबकि बहुत कम वजन हार्मोन संतुलन को प्रभावित कर सकता है।',
    associatedWithEn: ['Insulin sensitivity', 'Type 2 diabetes risk', 'Hormone balance'],
    associatedWithHi: ['इंसुलिन संवेदनशीलता', 'टाइप 2 मधुमेह जोखिम', 'हार्मोन संतुलन'],
  },
  lungs_digestion: {
    titleHi: 'फेफड़े और पाचन',
    highHi: 'पेट के आसपास अतिरिक्त वजन डायाफ्राम और आमाशय पर दबाव डाल सकता है, जो सांस फूलने, स्लीप एपनिया, एसिड रिफ्लक्स और पित्ताशय की समस्या से जुड़ा है।',
    lowHi: 'कम बीएमआई के लिए सामान्य श्वसन और पाचन बना रहता है (स्रोत में विशेष बदलाव नहीं)।',
    whatThisMeansEn: 'Abdominal pressure can gently crowd the diaphragm and stomach, affecting breathing depth and reflux.',
    whatThisMeansHi: 'पेट का दबाव डायाफ्राम और आमाशय पर हल्का दबाव डाल सकता है, जिससे सांस की गहराई और एसिड रिफ्लक्स प्रभावित हो सकते हैं।',
    associatedWithEn: ['Breathing depth', 'Acid reflux (GERD)', 'Sleep apnoea / Gallbladder'],
    associatedWithHi: ['सांस की गहराई', 'एसिड रिफ्लक्स', 'स्लीप एपनिया / पित्ताशय'],
  },
  bones_joints_kidneys: {
    titleHi: 'हड्डियाँ, जोड़ और गुर्दे',
    highHi: 'अधिक वजन घुटनों और कूल्हों पर अतिरिक्त भार डालता है और गुर्दे की पथरी व क्रॉनिक किडनी रोग के जोखिम से जुड़ा है।',
    lowHi: 'कम बीएमआई कम हड्डी घनत्व (ऑस्टियोपोरोसिस), एनीमिया और कमजोर प्रतिरक्षा से जुड़ा हो सकता है।',
    whatThisMeansEn: 'Weight changes mechanical load on hips and knees as well as renal filtration workload and bone density.',
    whatThisMeansHi: 'वजन कूल्हों व घुटनों के भार, गुर्दे के कार्य और हड्डियों के घनत्व से जुड़ा होता है।',
    associatedWithEn: ['Knee & hip load', 'Kidney workload', 'Bone density / Anaemia'],
    associatedWithHi: ['घुटने व कूल्हे का भार', 'गुर्दे का कार्यभार', 'हड्डी घनत्व / एनीमिया'],
  },
  skin_temperature: {
    titleHi: 'त्वचा और तापमान नियंत्रण',
    highHi: 'शरीर की वसा परत ऊष्मा को रोकती है और कुशनिंग प्रदान करती है।',
    lowHi: 'बहुत कम बीएमआई रूखी त्वचा और जल्दी ठंड लगने से जुड़ा हो सकता है।',
    whatThisMeansEn: 'Subcutaneous fat acts as thermal insulation; a thinner layer lets body heat escape faster.',
    whatThisMeansHi: 'त्वचा के नीचे की वसा परत शरीर की गर्मी बनाए रखने में मदद करती है।',
    associatedWithEn: ['Thermal insulation', 'Heat retention', 'Cold sensitivity'],
    associatedWithHi: ['तापीय सुरक्षा', 'गर्मी का संरक्षण', 'ठंड के प्रति संवेदनशीलता'],
  },
};

export interface BmiClipVisualState {
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  meshOverrides: Record<string, EvaluatedMeshOverride>;
  nurseMode: 'internal' | 'muscles' | 'skeleton';
  particleMode: 'blood_dense' | 'blood_pale' | 'glucose' | 'acid' | 'none';
  overlayLabel: string;
}

export function buildBmiCategoryVisuals(
  category: BmiCategory,
  bandId: BmiBandId,
  clipProgress: number,
  options: { illnessDehydration?: boolean; sideView?: boolean } = {}
): BmiClipVisualState {
  const isHigh = bandId === 'overweight' || bandId === 'obese';
  const isLow = bandId === 'underweight';
  const pulse = 0.5 + 0.5 * Math.sin(clipProgress * Math.PI * 4);
  const overrides: Record<string, EvaluatedMeshOverride> = {};

  if (category.id === 'heart_vessels') {
    const color = isHigh ? '#dc2626' : isLow && options.illnessDehydration ? '#93c5fd' : '#e11d48';
    const intensity = isHigh ? 0.85 + 0.4 * pulse : isLow ? 0.35 + 0.25 * pulse : 0.45;
    for (const m of category.visual.focus) {
      overrides[m] = {
        emissive: color,
        emissiveIntensity: intensity,
        color: isLow ? '#fca5a5' : '#b91c1c',
      };
    }
    return {
      cameraPos: [0.35, 1.38, 0.72],
      cameraTarget: [0.01, 1.33, 0.04],
      meshOverrides: overrides,
      nurseMode: 'internal',
      particleMode: isHigh ? 'blood_dense' : isLow ? 'blood_pale' : 'none',
      overlayLabel: isHigh
        ? 'Higher BMI: stronger heart workload & tighter red arterial flow'
        : isLow
          ? 'Low BMI: thinner paler flow (illness/dehydration reserve cue)'
          : 'Typical BMI: balanced cardiac workload',
    };
  }

  if (category.id === 'metabolism_hormones') {
    for (const m of category.visual.focus) {
      overrides[m] = {
        emissive: isHigh ? '#f59e0b' : isLow ? '#64748b' : '#38bdf8',
        emissiveIntensity: isHigh ? 0.75 + 0.3 * pulse : isLow ? 0.2 : 0.35,
      };
    }
    return {
      cameraPos: [0.36, 1.08, 0.78],
      cameraTarget: [0.0, 1.05, 0.04],
      meshOverrides: overrides,
      nurseMode: 'internal',
      particleMode: isHigh ? 'glucose' : 'none',
      overlayLabel: isHigh
        ? 'Higher BMI: pancreas workload glow + visceral fat + crowded glucose'
        : isLow
          ? 'Low BMI: reduced metabolic reserves'
          : 'Typical BMI: balanced insulin signaling',
    };
  }

  if (category.id === 'lungs_digestion') {
    for (const m of category.visual.focus) {
      const isAcid = m === 'Oesophagus' || m === 'Stomach';
      overrides[m] = {
        emissive: isHigh ? (isAcid ? '#f97316' : '#38bdf8') : '#22c55e',
        emissiveIntensity: isHigh ? 0.65 + 0.25 * pulse : 0.25,
      };
    }
    return {
      cameraPos: options.sideView ? [0.95, 1.2, 0.25] : [0.38, 1.2, 0.95],
      cameraTarget: [0.0, 1.15, 0.02],
      meshOverrides: overrides,
      nurseMode: 'internal',
      particleMode: isHigh ? 'acid' : 'none',
      overlayLabel: isHigh
        ? 'Higher BMI: subtle upward diaphragm pressure + shallower breathing + reflux cue'
        : 'Typical / Low BMI: normal diaphragm excursion',
    };
  }

  if (category.id === 'bones_joints_kidneys') {
    for (const m of category.visual.focus) {
      const isKidney = /Kidney|Urinary/i.test(m);
      overrides[m] = {
        emissive: isHigh ? (isKidney ? '#f59e0b' : '#ef4444') : isLow ? '#60a5fa' : '#38bdf8',
        emissiveIntensity: isHigh ? 0.7 + 0.25 * pulse : isLow ? 0.45 : 0.25,
      };
    }
    return {
      cameraPos: [0.45, 0.78, 1.35],
      cameraTarget: [0.0, 0.68, 0.0],
      meshOverrides: overrides,
      nurseMode: isLow ? 'skeleton' : 'internal',
      particleMode: 'none',
      overlayLabel: isHigh
        ? 'Higher BMI: hip/knee load stress + kidney workload illustration'
        : isLow
          ? 'Low BMI: lower bone density illustration + anaemia cue'
          : 'Typical BMI: balanced joint & renal load',
    };
  }

  // skin_temperature
  return {
    cameraPos: [0.42, 1.15, 1.25],
    cameraTarget: [0.0, 1.08, 0.0],
    meshOverrides: overrides,
    nurseMode: 'internal',
    particleMode: 'none',
    overlayLabel: isHigh
      ? 'Higher BMI: thicker warm-yellow adipose insulation layer'
      : isLow
        ? 'Low BMI: thin fat layer + cooler skin tint + faster heat loss'
        : 'Typical BMI: balanced subcutaneous insulation',
  };
}
