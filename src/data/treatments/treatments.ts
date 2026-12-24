import type {
  AnchorRef,
  MicroIllustrationId,
  PrecautionClip,
  TreatmentGraphPoint,
  TreatmentRoute,
  TreatmentScript,
  TreatmentShot,
} from '../../types/treatment';

function defaultGraph(peakRelief = 82): TreatmentGraphPoint[] {
  return [
    { label: '0m', progress: 0, symptomScore: 8.5, reliefLevel: 5 },
    { label: '15m', progress: 0.2, symptomScore: 7.8, reliefLevel: 15 },
    { label: '30m', progress: 0.4, symptomScore: 5.5, reliefLevel: 45 },
    { label: '60m', progress: 0.65, symptomScore: 2.8, reliefLevel: peakRelief },
    { label: '2h', progress: 0.85, symptomScore: 2.0, reliefLevel: peakRelief + 6 },
    { label: '4h', progress: 1.0, symptomScore: 2.6, reliefLevel: peakRelief - 8 },
  ];
}

function makeOralShots(opts: {
  target: AnchorRef;
  targetMeshes: string[];
  symptomTitle: string;
  dissolveCaption: string;
  bloodCaption: string;
  effectCaption: string;
  effectCaptionHi?: string;
  calmCaption: string;
  chips: { label: string; from: string; to: string }[];
  micro: MicroIllustrationId;
  activeColor?: string;
  calmColor?: string;
}): TreatmentShot[] {
  const activeColor = opts.activeColor ?? '#ef4444';
  const calmColor = opts.calmColor ?? '#22c55e';
  return [
    {
      id: 'take',
      title: 'Take Medicine',
      caption: `Hand lifts the tablet to the mouth; jaw opens gently as ${opts.symptomTitle.toLowerCase()} glows at the target.`,
      captionHi: 'हाथ दवा को मुँह तक ले जाता है; लक्ष्य अंग पर लक्षण का प्रभाव दिखाई देता है।',
      durationSec: 2.8,
      camera: { focus: 'mouth', distance: 0.68, angle: 'front' },
      actions: [
        { type: 'armRaise', at: 0, over: 0.5 },
        { type: 'handToMouth', at: 0.2, over: 0.7 },
        { type: 'openMouth', at: 0.5, over: 0.4 },
      ],
      effects: [{ meshes: opts.targetMeshes, property: 'emissive', from: activeColor, to: activeColor }],
      hud: { chips: opts.chips },
    },
    {
      id: 'swallow',
      title: 'Swallow & Esophagus',
      caption: 'Cutaway reveals the tablet sliding down the esophagus via smooth peristaltic waves into the stomach.',
      captionHi: 'दवा भोजन नली (ईसोफेगस) से होते हुए पेट में पहुँचती है।',
      durationSec: 2.6,
      camera: { focus: 'esophagus', distance: 0.85, angle: 'front' },
      actions: [
        { type: 'swallow', at: 0, over: 0.6 },
        { type: 'peristalsis', site: 'esophagus', at: 0.2, over: 0.8 },
      ],
      particles: [
        { kind: 'medicine', path: ['mouth', 'pharynx', 'esophagus', 'stomach'], color: '#38bdf8', count: 16, speed: 0.55 },
      ],
      effects: [{ meshes: ['Oesophagus'], property: 'emissive', from: '#1e88ff', to: '#38bdf8' }],
      ghost: { fadeOthersTo: 0.12, keep: ['esophagus', 'stomach'] },
    },
    {
      id: 'absorb',
      title: 'Stomach & Gut Absorption',
      caption: opts.dissolveCaption,
      captionHi: 'पेट में घुलकर छोटी आंत की विली से रक्त प्रवाह में अवशोषण होता है।',
      durationSec: 2.8,
      camera: { focus: 'stomach', distance: 0.78, angle: 'front' },
      actions: [{ type: 'pillDissolve', site: 'stomach', at: 0.1, over: 0.7 }],
      particles: [
        { kind: 'medicine', path: ['stomach', 'smallIntestine', 'liver'], color: '#22d3ee', count: 20, speed: 0.45 },
      ],
      effects: [
        { meshes: ['Stomach', 'Jejunum'], property: 'emissive', from: '#f59e0b', to: '#22d3ee' },
      ],
      micro: 'villi',
    },
    {
      id: 'bloodstream',
      title: 'Heart & Bloodstream',
      caption: opts.bloodCaption,
      captionHi: 'दवा के कण हृदय और धमनियों से होकर पूरे शरीर में पहुँचते हैं।',
      durationSec: 2.6,
      camera: { focus: 'heart', distance: 0.82, angle: 'front' },
      particles: [
        { kind: 'blood', path: ['liver', 'heart', 'aorta', opts.target], color: '#38bdf8', count: 24, speed: 0.65 },
      ],
      effects: [
        { meshes: ['Left ventricle', 'Right ventricle', 'Ascending aorta'], property: 'emissive', from: '#ef4444', to: '#38bdf8' },
      ],
    },
    {
      id: 'effect',
      title: 'Target Action',
      caption: opts.effectCaption,
      captionHi: opts.effectCaptionHi ?? opts.effectCaption,
      durationSec: 3.0,
      camera: { focus: opts.target, distance: 0.62, angle: 'auto' },
      actions: [{ type: 'energyWave', site: opts.target, at: 0.2, over: 0.8 }],
      effects: [
        { meshes: opts.targetMeshes, property: 'emissive', from: activeColor, to: calmColor },
      ],
      ghost: { fadeOthersTo: 0.15, keep: [opts.target] },
      hud: { chips: opts.chips },
      micro: opts.micro,
    },
    {
      id: 'calm',
      title: 'Calm Recovery (After)',
      caption: opts.calmCaption,
      captionHi: 'दवा का असर चरम पर है और ऊतक शांत अवस्था में लौट आते हैं।',
      durationSec: 2.4,
      camera: { focus: 'full_body', distance: 2.4, angle: 'front' },
      effects: [
        { meshes: opts.targetMeshes, property: 'emissive', from: calmColor, to: calmColor },
      ],
      hud: { chips: opts.chips },
    },
  ];
}

function makeDirectRouteShots(opts: {
  route: TreatmentRoute;
  target: AnchorRef;
  targetMeshes: string[];
  openTitle: string;
  openCaption: string;
  travelPath: AnchorRef[];
  effectCaption: string;
  calmCaption: string;
  chips: { label: string; from: string; to: string }[];
  micro: MicroIllustrationId;
  activeColor?: string;
  calmColor?: string;
}): TreatmentShot[] {
  const activeColor = opts.activeColor ?? '#ef4444';
  const calmColor = opts.calmColor ?? '#22c55e';
  const openAction =
    opts.route === 'inhaler'
      ? 'inhaleMist'
      : opts.route === 'eye_drops'
        ? 'eyeDrop'
        : opts.route === 'nasal'
          ? 'nasalSpray'
          : opts.route === 'topical'
            ? 'applyGel'
            : opts.route === 'sublingual'
              ? 'sublingualDissolve'
              : 'injectNeedle';

  return [
    {
      id: 'take',
      title: opts.openTitle,
      caption: opts.openCaption,
      durationSec: 2.8,
      camera: { focus: opts.travelPath[0] ?? opts.target, distance: 0.78, angle: 'front' },
      actions: [{ type: openAction, site: opts.travelPath[0] ?? opts.target, at: 0.15, over: 0.8 }],
      effects: [{ meshes: opts.targetMeshes, property: 'emissive', from: activeColor, to: activeColor }],
      hud: { chips: opts.chips },
    },
    {
      id: 'travel',
      title: 'Direct Pathway',
      caption: 'Active particles travel directly along the anatomical route toward the target tissue.',
      durationSec: 2.8,
      camera: { focus: opts.target, distance: 0.82, angle: 'front' },
      particles: [
        { kind: 'medicine', path: opts.travelPath, color: '#38bdf8', count: 22, speed: 0.6 },
      ],
      ghost: { fadeOthersTo: 0.14, keep: opts.travelPath },
    },
    {
      id: 'effect',
      title: 'Target Tissue Response',
      caption: opts.effectCaption,
      durationSec: 3.0,
      camera: { focus: opts.target, distance: 0.64, angle: 'auto' },
      actions: [{ type: 'energyWave', site: opts.target, at: 0.2, over: 0.8 }],
      effects: [{ meshes: opts.targetMeshes, property: 'emissive', from: activeColor, to: calmColor }],
      hud: { chips: opts.chips },
      micro: opts.micro,
    },
    {
      id: 'calm',
      title: 'Calm Recovery',
      caption: opts.calmCaption,
      durationSec: 2.4,
      camera: { focus: 'full_body', distance: 2.35, angle: 'front' },
      effects: [{ meshes: opts.targetMeshes, property: 'emissive', from: calmColor, to: calmColor }],
      hud: { chips: opts.chips },
    },
  ];
}

const SHARED_PRECAUTIONS: Record<string, PrecautionClip[]> = {
  nsaid: [
    {
      id: 'nsaid-empty',
      kind: 'dont',
      title: 'Avoid NSAID on an empty stomach',
      summary: 'Taking NSAIDs without food can irritate the stomach lining.',
      shot: {
        id: 'p-nsaid',
        title: 'Gastric Irritation Risk',
        caption: 'Without food buffer, NSAID exposure increases redness along the stomach lining.',
        durationSec: 4,
        camera: { focus: 'stomach', distance: 0.72, angle: 'front' },
        effects: [{ meshes: ['Stomach'], property: 'emissive', from: '#f59e0b', to: '#ef4444' }],
      },
    },
    {
      id: 'paracetamol-alcohol',
      kind: 'dont',
      title: 'Avoid heavy alcohol with paracetamol',
      summary: 'Increases metabolic stress on the liver.',
      shot: {
        id: 'p-liver',
        title: 'Hepatic Stress',
        caption: 'Liver enzymes face extra load when processing both alcohol and paracetamol.',
        durationSec: 4,
        camera: { focus: 'liver', distance: 0.78, angle: 'front' },
        effects: [{ meshes: ['Liver'], property: 'emissive', from: '#f59e0b', to: '#ef4444' }],
      },
    },
  ],
  kidney: [
    {
      id: 'low-water',
      kind: 'dont',
      title: 'Too little water slows stone clearance',
      summary: 'Concentrated urine slows flow and keeps the stone lodged in the ureter.',
      shot: {
        id: 'p-water-low',
        title: 'Low Hydration = Slow Urine Flow',
        caption: 'Urine flow drops and ureteral irritation intensifies.',
        durationSec: 4,
        camera: { focus: 'kidney_r', distance: 0.75, angle: 'front' },
        effects: [{ meshes: ['Kidney.r', 'Ureter.r'], property: 'emissive', from: '#f59e0b', to: '#ef4444' }],
      },
    },
    {
      id: 'high-water',
      kind: 'do',
      title: 'Steady water intake flushes the ureter',
      summary: 'Dilute urine helps propel small stones toward the bladder.',
      shot: {
        id: 'p-water-ok',
        title: 'Hydrated Flow',
        caption: 'Steady fluid flow clears the ureteral path smoothly.',
        durationSec: 4,
        camera: { focus: 'ureter_r', distance: 0.75, angle: 'front' },
        particles: [{ kind: 'urine', path: ['kidney_r', 'ureter_r', 'bladder', 'urethra'], color: '#38bdf8', count: 24, speed: 0.8 }],
        effects: [{ meshes: ['Kidney.r', 'Ureter.r', 'Urinary bladder'], property: 'emissive', from: '#38bdf8', to: '#22c55e' }],
      },
    },
  ],
  asthma: [
    {
      id: 'smoke-asthma',
      kind: 'dont',
      title: 'Avoid smoke & dust triggers',
      summary: 'Irritants narrow the bronchi and thicken airway mucus.',
      shot: {
        id: 'p-smoke',
        title: 'Bronchial Constriction',
        caption: 'Smoke irritates the trachea and main bronchi, narrowing airflow.',
        durationSec: 4,
        camera: { focus: 'trachea', distance: 0.75, angle: 'front' },
        effects: [
          { meshes: ['Trachea', 'Left main bronchus', 'Right main bronchus'], property: 'emissive', from: '#f59e0b', to: '#ef4444' },
          { meshes: ['Superior lobe of right lung', 'Superior lobe of left lung'], property: 'emissive', from: '#64748b', to: '#b45309' },
        ],
      },
    },
  ],
  bp: [
    {
      id: 'high-salt',
      kind: 'dont',
      title: 'Limit high-salt meals',
      summary: 'Excess sodium retains fluid and raises arterial pressure.',
      shot: {
        id: 'p-salt',
        title: 'Arterial Pressure Load',
        caption: 'Aorta and cardiac ventricles work harder under high sodium load.',
        durationSec: 4,
        camera: { focus: 'heart', distance: 0.85, angle: 'front' },
        effects: [{ meshes: ['Ascending aorta', 'Left ventricle'], property: 'emissive', from: '#f59e0b', to: '#ef4444' }],
      },
    },
  ],
  diabetes: [
    {
      id: 'walk-meals',
      kind: 'do',
      title: 'Gentle 15-min walk after meals',
      summary: 'Leg muscles absorb circulating glucose naturally.',
      shot: {
        id: 'p-walk',
        title: 'Muscle Glucose Uptake',
        caption: 'Active quadriceps muscles absorb glucose particles from the bloodstream.',
        durationSec: 4,
        camera: { focus: 'knee_r', distance: 1.05, angle: 'front' },
        effects: [
          { meshes: ['Rectus femoris muscle.r', 'Rectus femoris muscle.l'], property: 'emissive', from: '#f59e0b', to: '#22c55e' },
        ],
      },
    },
  ],
};

export const TREATMENT_SCRIPTS: TreatmentScript[] = [
  // 1. Headache
  {
    id: 'headache',
    title: 'Headache / Tension Headache',
    category: 'Neurology',
    problem: 'Pain signaling & pericranial muscle tension',
    route: 'oral',
    medicine: {
      name: 'Paracetamol (Oral Tablet)',
      class: 'Analgesic / Antipyretic',
      mechanism: 'Modulates central prostaglandin synthesis in the brain to reduce pain perception.',
      onsetMin: [30, 45],
      peakMin: 90,
      durationHr: [4, 6],
      whatYouFeel: 'Throbbing forehead/temple tension gradually softens over 30–60 minutes.',
      cautions: ['Do not exceed recommended daily total; check combination cold tablets.', 'Avoid heavy alcohol use.'],
      seeDoctorIf: ['Sudden severe "thunderclap" headache', 'Fever with stiff neck or confusion', 'Vision changes or weakness'],
    },
    pathwayLabels: ['Mouth', 'Esophagus', 'Stomach', 'Small Intestine', 'Liver', 'Heart', 'Brain'],
    shots: makeOralShots({
      target: 'brain',
      targetMeshes: ['Cingulate gyrus (Posteroventral part*).l', 'Cingulate gyrus (Posteroventral part*).r', 'Temporalis muscle.l', 'Temporalis muscle.r'],
      symptomTitle: 'Headache pain',
      dissolveCaption: 'Tablet dissolves in the stomach and absorbs across small-intestinal villi into portal circulation.',
      bloodCaption: 'Active analgesic circulates through the heart and ascending aorta toward cranial vessels.',
      effectCaption: 'Central pain signaling calms and pericranial temporalis tension relaxes.',
      calmCaption: 'Headache intensity drops smoothly from 8/10 to 2/10.',
      chips: [{ label: 'Pain', from: '8 / 10', to: '2 / 10' }, { label: 'Phase', from: 'Active Pain', to: 'Calm' }],
      micro: 'synapse',
    }),
    graph: defaultGraph(84),
    precautions: SHARED_PRECAUTIONS.nsaid,
  },

  // 2. Migraine
  {
    id: 'migraine',
    title: 'Migraine Episode',
    category: 'Neurology',
    problem: 'Dilated cranial vessels & trigeminal neuro-inflammation',
    route: 'oral',
    medicine: {
      name: 'Migraine Tablet (Triptan Class)',
      class: '5-HT1B/1D Receptor Agonist',
      mechanism: 'Gently constricts dilated cranial blood vessels and calms trigeminal nerve firing.',
      onsetMin: [30, 60],
      peakMin: 120,
      durationHr: [4, 8],
      whatYouFeel: 'One-sided throbbing, light sensitivity, and nausea ease as cranial vessels stabilize.',
      cautions: ['Best taken early at aura/onset; ask a doctor if you have heart or BP conditions.'],
      seeDoctorIf: ['First severe migraine over age 50', 'Slurred speech or one-sided numbness'],
    },
    pathwayLabels: ['Mouth', 'Esophagus', 'Stomach', 'Small Intestine', 'Heart', 'Cranial Vessels'],
    shots: makeOralShots({
      target: 'brain',
      targetMeshes: ['Superior frontal gyrus.l', 'Superior frontal gyrus.r', 'Cingulate gyrus (Posteroventral part*).l'],
      symptomTitle: 'Cranial vessel pulsing',
      dissolveCaption: 'Dissolves in the stomach and enters systemic circulation via the jejunum.',
      bloodCaption: 'Travels via carotid/cranial circulation to dilated meningeal vessels.',
      effectCaption: 'Receptor binding calms neurogenic inflammation and stabilizes cranial blood flow.',
      calmCaption: 'Sensory sensitivity and throbbing pain subside.',
      chips: [{ label: 'Pain', from: '9 / 10', to: '2 / 10' }, { label: 'Vessel Tone', from: 'Dilated', to: 'Balanced' }],
      micro: 'receptor',
    }),
    graph: defaultGraph(80),
    precautions: SHARED_PRECAUTIONS.nsaid,
  },

  // 3. Fever
  {
    id: 'fever',
    title: 'Fever (Pyrexia)',
    category: 'Systemic',
    problem: 'Elevated hypothalamic temperature set-point',
    route: 'oral',
    medicine: {
      name: 'Antipyretic Tablet (Paracetamol)',
      class: 'Antipyretic',
      mechanism: 'Resets the hypothalamic thermostat set-point, promoting gentle heat dissipation.',
      onsetMin: [30, 60],
      peakMin: 90,
      durationHr: [4, 6],
      whatYouFeel: 'Chills fade, mild sweating begins, and body temperature drifts down toward 37.0°C.',
      cautions: ['Stay hydrated with water or ORS.', 'Ask a doctor for persistent fever > 3 days.'],
      seeDoctorIf: ['Temperature ≥ 39.5°C', 'Confusion, breathing trouble, or rash'],
    },
    pathwayLabels: ['Mouth', 'Esophagus', 'Stomach', 'Intestine', 'Bloodstream', 'Hypothalamus'],
    shots: makeOralShots({
      target: 'brain',
      targetMeshes: ['Hypothalamus', 'Skin'],
      symptomTitle: 'Fever thermal load',
      dissolveCaption: 'Absorbed rapidly in the upper small intestine.',
      bloodCaption: 'Crosses into cerebral circulation to reach the hypothalamus.',
      effectCaption: 'Hypothalamic thermostat resets; thermal flush across skin cools toward normal.',
      calmCaption: 'Body temperature settles from 39.0°C toward 37.0°C.',
      chips: [{ label: 'Temp', from: '39.0 °C', to: '37.0 °C' }, { label: 'Comfort', from: 'Chills', to: 'Balanced' }],
      micro: 'synapse',
      activeColor: '#f97316',
    }),
    graph: defaultGraph(85),
    precautions: SHARED_PRECAUTIONS.nsaid,
  },

  // 4. Body / Muscle / Joint Pain
  {
    id: 'muscle-pain',
    title: 'Body, Back & Joint Pain',
    category: 'Musculoskeletal',
    problem: 'Local prostaglandin-driven muscle & joint inflammation',
    route: 'oral',
    medicine: {
      name: 'NSAID Tablet (Ibuprofen Class)',
      class: 'Anti-inflammatory Analgesic',
      mechanism: 'Inhibits COX enzymes to lower inflammatory prostaglandins in sore muscles and joints.',
      onsetMin: [25, 45],
      peakMin: 90,
      durationHr: [4, 6],
      whatYouFeel: 'Stiffness and localized aching ease so movement feels smoother.',
      cautions: ['Take with food or milk to protect the stomach lining.', 'Ask a doctor if you have kidney or ulcer history.'],
      seeDoctorIf: ['Severe swelling after injury', 'Inability to bear weight', 'Dark stools or stomach pain'],
    },
    pathwayLabels: ['Mouth', 'Esophagus', 'Stomach', 'Intestine', 'Bloodstream', 'Target Muscle / Joint'],
    shots: makeOralShots({
      target: 'knee_r',
      targetMeshes: ['Rectus femoris muscle.r', 'Vastus lateralis muscle.r', 'Acromial part of deltoid muscle.r', 'Descending part of trapezius muscle.r'],
      symptomTitle: 'Muscle inflammation',
      dissolveCaption: 'Dissolves in the stomach (buffered by food) and absorbs in the small intestine.',
      bloodCaption: 'Circulates through systemic arteries to inflamed skeletal muscle and joint tissues.',
      effectCaption: 'Local prostaglandin signaling drops; red muscle glow calms to normal.',
      calmCaption: 'Soreness decreases and joint mobility improves.',
      chips: [{ label: 'Pain', from: '7.5 / 10', to: '2.0 / 10' }, { label: 'Swelling', from: 'Inflamed', to: 'Calm' }],
      micro: 'receptor',
    }),
    graph: defaultGraph(82),
    precautions: SHARED_PRECAUTIONS.nsaid,
  },

  // 5. Cough / Sore Throat
  {
    id: 'cough-dry',
    title: 'Dry Cough & Sore Throat',
    category: 'Respiratory',
    problem: 'Pharyngeal & tracheal cough-reflex irritation',
    route: 'syrup',
    medicine: {
      name: 'Cough Syrup / Soothing Demulcent',
      class: 'Antitussive / Throat Coater',
      mechanism: 'Coats irritated pharyngeal mucosa locally and calms the brainstem cough reflex.',
      onsetMin: [15, 30],
      peakMin: 60,
      durationHr: [4, 6],
      whatYouFeel: 'Scratchy throat irritation cools quickly and dry coughing bouts space out.',
      cautions: ['Use measuring cup, not household spoons.', 'Check labels for drowsiness.'],
      seeDoctorIf: ['Cough lasting > 2–3 weeks', 'High fever, chest pain, or coughing blood'],
    },
    pathwayLabels: ['Mouth', 'Pharynx', 'Esophagus', 'Stomach', 'Bloodstream', 'Trachea'],
    shots: makeOralShots({
      target: 'trachea',
      targetMeshes: ['Trachea', 'Left main bronchus', 'Right main bronchus'],
      symptomTitle: 'Airway irritation',
      dissolveCaption: 'Soothing syrup coats the pharynx/esophagus and absorbs in the gut.',
      bloodCaption: 'Circulates to calm hyper-reactive airway cough receptors.',
      effectCaption: 'Tracheal and bronchial irritation cools; cough reflex settles.',
      calmCaption: 'Airway mucosa returns to a calm, comfortable state.',
      chips: [{ label: 'Cough', from: 'Frequent', to: 'Calm' }],
      micro: 'alveolus',
      activeColor: '#f59e0b',
    }),
    graph: defaultGraph(78),
    precautions: SHARED_PRECAUTIONS.asthma,
  },

  // 6. Asthma (Inhaler)
  {
    id: 'asthma',
    title: 'Asthma / Shortness of Breath',
    category: 'Respiratory',
    problem: 'Bronchial smooth-muscle constriction & airflow resistance',
    route: 'inhaler',
    medicine: {
      name: 'Inhaled Bronchodilator',
      class: 'Short-Acting Beta-2 Agonist',
      mechanism: 'Delivered directly to airway beta-2 receptors, relaxing constricted bronchial smooth muscle.',
      onsetMin: [3, 5],
      peakMin: 30,
      durationHr: [4, 6],
      whatYouFeel: 'Chest tightness opens up within minutes and breathing feels deeper.',
      cautions: ['Rinse mouth after steroid inhalers.', 'Carry rescue inhaler as advised by your doctor.'],
      seeDoctorIf: ['Rescue inhaler needed frequently', 'Blue lips or difficulty speaking full sentences'],
    },
    pathwayLabels: ['Mouth', 'Trachea', 'Bronchi', 'Lung Alveoli'],
    shots: makeDirectRouteShots({
      route: 'inhaler',
      target: 'lungs',
      targetMeshes: ['Trachea', 'Left main bronchus', 'Right main bronchus', 'Superior lobe of right lung', 'Superior lobe of left lung'],
      openTitle: 'Inhale Mist',
      openCaption: 'Inhaler releases fine aerosol mist as the user takes a slow, deep breath.',
      travelPath: ['mouth', 'trachea', 'lungs'],
      effectCaption: 'Bronchial tubes widen smoothly; alveolar oxygen transfer improves.',
      calmCaption: 'Steady, deep lung expansion is restored.',
      chips: [{ label: 'SpO2', from: '91%', to: '98%' }, { label: 'Airway', from: 'Narrowed', to: 'Open' }],
      micro: 'alveolus',
      activeColor: '#f59e0b',
    }),
    graph: defaultGraph(90),
    precautions: SHARED_PRECAUTIONS.asthma,
  },

  // 7. Acidity / GERD
  {
    id: 'acidity',
    title: 'Acidity / Heartburn (GERD)',
    category: 'Digestive',
    problem: 'Gastric acid irritation at lower esophageal sphincter',
    route: 'syrup',
    medicine: {
      name: 'Antacid / Acid Suppressant',
      class: 'Acid Buffer / PPI',
      mechanism: 'Buffers stomach acid directly (antacid) or reduces acid-pump secretion (PPI).',
      onsetMin: [5, 15],
      peakMin: 45,
      durationHr: [2, 12],
      whatYouFeel: 'Burning sensation behind the breastbone cools down within minutes.',
      cautions: ['Avoid lying flat immediately after meals.', 'Ask a doctor if heartburn occurs > 2x/week.'],
      seeDoctorIf: ['Chest pain radiating to arm/jaw (seek emergency care)', 'Difficulty swallowing or weight loss'],
    },
    pathwayLabels: ['Mouth', 'Esophagus', 'Stomach'],
    shots: makeDirectRouteShots({
      route: 'syrup',
      target: 'stomach',
      targetMeshes: ['Stomach', 'Oesophagus'],
      openTitle: 'Swallow Cooling Suspension',
      openCaption: 'Liquid antacid coats the lower esophagus and enters the stomach.',
      travelPath: ['mouth', 'esophagus', 'stomach'],
      effectCaption: 'Excess gastric acid is neutralized; irritated stomach lining cools from red to calm.',
      calmCaption: 'Gastric pH stabilizes and heartburn subsides.',
      chips: [{ label: 'Burning', from: 'High', to: 'Calm' }, { label: 'pH', from: 'Acidic', to: 'Buffered' }],
      micro: 'villi',
      activeColor: '#f97316',
    }),
    graph: defaultGraph(88),
    precautions: SHARED_PRECAUTIONS.nsaid,
  },

  // 8. Kidney Stone (Flagship)
  {
    id: 'kidney-stone',
    title: 'Kidney Stone Clearance',
    category: 'Urinary',
    problem: 'Calcium oxalate stone obstructing right ureter',
    route: 'oral',
    isFlagship: true,
    medicine: {
      name: 'Ureteral Relaxant + Hydration',
      class: 'Alpha-Blocker + Fluid Therapy',
      mechanism: 'Relaxes ureteral smooth muscle while increased urine flow propels the stone downward.',
      onsetMin: [60, 180],
      peakMin: 360,
      durationHr: [12, 24],
      whatYouFeel: 'Flank cramping eases as the ureter relaxes and urine flushes the stone into the bladder.',
      cautions: ['<5 mm stones often pass in days–weeks; 5–10 mm take longer; >10 mm usually need a procedure.', 'Drink steady water unless restricted by your doctor.'],
      seeDoctorIf: ['Fever with chills (medical emergency)', 'Unable to pass urine', 'Uncontrolled pain or vomiting'],
    },
    pathwayLabels: ['Right Kidney', 'Renal Pelvis', 'Right Ureter (3 narrow points)', 'Bladder', 'Urethra', 'Exit'],
    shots: [
      {
        id: 'formation',
        title: 'Formation & Calyx',
        caption: 'Stone forms in the right renal pelvis; hydronephrosis causes kidney swelling and flank pain.',
        durationSec: 2.8,
        camera: { focus: 'kidney_r', distance: 0.72, angle: 'front' },
        effects: [{ meshes: ['Kidney.r', 'Renal pelvis.r'], property: 'emissive', from: '#f59e0b', to: '#ef4444' }],
        hud: { chips: [{ label: 'Pain', from: '8 / 10', to: '7 / 10' }, { label: 'Stage', from: 'Calyx', to: 'PUJ' }] },
      },
      {
        id: 'ureter',
        title: 'Ureter Transit (3 Narrow Points)',
        caption: 'Stone slows at the PUJ, pelvic brim, and VUJ; medication relaxes the ureter while hydration boosts urine flow.',
        durationSec: 3.4,
        camera: { focus: 'ureter_r', distance: 0.8, angle: 'front' },
        particles: [{ kind: 'urine', path: ['kidney_r', 'ureter_r', 'bladder'], color: '#38bdf8', count: 24, speed: 0.65 }],
        effects: [{ meshes: ['Ureter.r'], property: 'emissive', from: '#ef4444', to: '#38bdf8' }],
        micro: 'nephron',
      },
      {
        id: 'bladder',
        title: 'Urinary Bladder & Urethra Exit',
        caption: 'Once in the bladder, pain drops sharply and the stone clears smoothly through the urethra.',
        durationSec: 3.0,
        camera: { focus: 'bladder', distance: 0.75, angle: 'front' },
        particles: [{ kind: 'urine', path: ['bladder', 'urethra'], color: '#38bdf8', count: 20, speed: 0.85 }],
        effects: [{ meshes: ['Urinary bladder', 'Urethra'], property: 'emissive', from: '#38bdf8', to: '#22c55e' }],
        hud: { chips: [{ label: 'Pain', from: '7 / 10', to: '0 / 10' }, { label: 'Status', from: 'Passing', to: 'Cleared' }] },
      },
    ],
    graph: defaultGraph(92),
    precautions: SHARED_PRECAUTIONS.kidney,
  },

  // 9. High BP
  {
    id: 'hypertension',
    title: 'High Blood Pressure',
    category: 'Cardiovascular',
    problem: 'Elevated arterial resistance & cardiac afterload',
    route: 'oral',
    medicine: {
      name: 'Antihypertensive Tablet',
      class: 'Vasodilator / ACEi / CCB Class',
      mechanism: 'Relaxes arterial smooth muscle, reducing blood pressure and heart workload.',
      onsetMin: [30, 60],
      peakMin: 180,
      durationHr: [12, 24],
      whatYouFeel: 'Most people feel normal; blood pressure readings gently move into target range.',
      cautions: ['Take consistently as prescribed; never stop abruptly without asking your doctor.'],
      seeDoctorIf: ['BP ≥ 180/120 with chest pain, headache, or vision changes', 'Dizziness when standing'],
    },
    pathwayLabels: ['Mouth', 'Esophagus', 'Stomach', 'Intestine', 'Heart', 'Aorta & Arteries'],
    shots: makeOralShots({
      target: 'aorta',
      targetMeshes: ['Ascending aorta', 'Abdominal aorta', 'Left ventricle', 'Right ventricle'],
      symptomTitle: 'Arterial pressure',
      dissolveCaption: 'Absorbed from the small intestine into systemic circulation.',
      bloodCaption: 'Relaxes arterial walls as blood leaves the left ventricle.',
      effectCaption: 'Vascular resistance eases; aortic and cardiac workload drops.',
      calmCaption: 'Blood pressure stabilizes toward 120/80 mmHg.',
      chips: [{ label: 'Systolic BP', from: '158 mmHg', to: '124 mmHg' }],
      micro: 'erythrocyte',
    }),
    graph: defaultGraph(82),
    precautions: SHARED_PRECAUTIONS.bp,
  },

  // 10. Type-2 Diabetes
  {
    id: 'diabetes',
    title: 'Type-2 Diabetes / High Sugar',
    category: 'Metabolic',
    problem: 'Elevated circulating glucose & insulin resistance',
    route: 'subcut',
    medicine: {
      name: 'Glucose-Lowering Therapy',
      class: 'Insulin / Metformin Pathway',
      mechanism: 'Signals liver and muscle cells to absorb glucose from the bloodstream.',
      onsetMin: [15, 45],
      peakMin: 90,
      durationHr: [4, 8],
      whatYouFeel: 'Post-meal fatigue and thirst improve as blood glucose normalizes.',
      cautions: ['Monitor blood sugar regularly; watch for low blood sugar (shakiness/sweating).'],
      seeDoctorIf: ['Blood sugar persistently > 250 mg/dL or < 70 mg/dL', 'Fruity breath or confusion'],
    },
    pathwayLabels: ['Subcut Site', 'Capillaries', 'Bloodstream', 'Liver & Pancreas'],
    shots: makeDirectRouteShots({
      route: 'subcut',
      target: 'liver',
      targetMeshes: ['Liver', 'Pancreas', 'Rectus femoris muscle.r'],
      openTitle: 'Subcutaneous Delivery',
      openCaption: 'Subcutaneous injection enters capillary bed and circulates to liver and muscles.',
      travelPath: ['stomach', 'liver', 'pancreas'],
      effectCaption: 'Hepatic glucose output drops and peripheral muscles take up blood glucose.',
      calmCaption: 'Blood sugar levels settle into a steady healthy range.',
      chips: [{ label: 'Glucose', from: '210 mg/dL', to: '118 mg/dL' }],
      micro: 'villi',
      activeColor: '#f59e0b',
    }),
    graph: defaultGraph(84),
    precautions: SHARED_PRECAUTIONS.diabetes,
  },

  // 11. Bacterial Infection
  {
    id: 'bacterial-infection',
    title: 'Bacterial Infection (Respiratory / UTI)',
    category: 'Infectious Disease',
    problem: 'Localized bacterial proliferation & inflammation',
    route: 'oral',
    medicine: {
      name: 'Antibiotic Course',
      class: 'Antibacterial',
      mechanism: 'Stops bacterial cell-wall or protein synthesis so immune cells clear the infection.',
      onsetMin: [60, 120],
      peakMin: 180,
      durationHr: [8, 12],
      whatYouFeel: 'Fever and local soreness improve over 2–3 days; finish the full prescribed course.',
      cautions: ['Complete the full prescribed course even after feeling better to prevent resistance.'],
      seeDoctorIf: ['Allergic rash or breathing trouble', 'Worsening fever after 48–72 hours'],
    },
    pathwayLabels: ['Mouth', 'Esophagus', 'Stomach', 'Intestine', 'Bloodstream', 'Lungs'],
    shots: makeOralShots({
      target: 'lungs',
      targetMeshes: ['Superior lobe of right lung', 'Inferior lobe of right lung'],
      symptomTitle: 'Bacterial inflammation',
      dissolveCaption: 'Absorbed into systemic blood to reach infected tissues.',
      bloodCaption: 'Distributed via pulmonary circulation to affected lung lobes.',
      effectCaption: 'Bacterial clusters shrink and tissue inflammation clears.',
      calmCaption: 'Healthy respiratory tissue tone is restored.',
      chips: [{ label: 'Infection', from: 'Active', to: 'Clearing' }],
      micro: 'alveolus',
      activeColor: '#84cc16',
    }),
    graph: defaultGraph(86),
    precautions: SHARED_PRECAUTIONS.asthma,
  },

  // 12–25: Compact data-driven treatments sharing the same engine
  ...[
    { id: 'allergy', title: 'Allergy / Hay Fever', cat: 'ENT', prob: 'Histamine-mediated mucosal swelling', med: 'Antihistamine Tablet', cls: 'H1 Antihistamine', target: 'trachea' as AnchorRef, meshes: ['Trachea', 'Skin'], micro: 'receptor' as MicroIllustrationId, chip: { label: 'Histamine', from: 'High', to: 'Blocked' } },
    { id: 'diarrhea', title: 'Diarrhea / Dehydration', cat: 'Digestive', prob: 'Fluid & electrolyte loss in intestine', med: 'Oral Rehydration Solution (ORS)', cls: 'Electrolyte Replacement', target: 'smallIntestine' as AnchorRef, meshes: ['Jejunum', 'Ascending colon', 'Transverse colon'], micro: 'villi' as MicroIllustrationId, chip: { label: 'Hydration', from: 'Low', to: 'Restored' } },
    { id: 'constipation', title: 'Constipation', cat: 'Digestive', prob: 'Slow colonic transit & dry stool', med: 'Osmotic Laxative + Fiber', cls: 'Osmotic Bowel Softener', target: 'colon' as AnchorRef, meshes: ['Ascending colon', 'Transverse colon', 'Descending colon'], micro: 'villi' as MicroIllustrationId, chip: { label: 'Motility', from: 'Slow', to: 'Regular' } },
    { id: 'nausea', title: 'Nausea & Vomiting', cat: 'Digestive', prob: 'Gastric & brainstem emetic signaling', med: 'Antiemetic Tablet', cls: '5-HT3 / Dopamine Modulator', target: 'stomach' as AnchorRef, meshes: ['Stomach', 'Duodenum'], micro: 'synapse' as MicroIllustrationId, chip: { label: 'Nausea', from: 'High', to: 'Settled' } },
    { id: 'toothache', title: 'Toothache / Jaw Pain', cat: 'Dental', prob: 'Dental nerve & masseter inflammation', med: 'Oral Analgesic', cls: 'NSAID / Paracetamol', target: 'mouth' as AnchorRef, meshes: ['Mandible', 'Deep part of masseter.r'], micro: 'synapse' as MicroIllustrationId, chip: { label: 'Pain', from: '8 / 10', to: '2 / 10' } },
    { id: 'sprain-fracture', title: 'Sprain / Fracture Recovery', cat: 'Orthopedics', prob: 'Local tissue edema & bone remodeling', med: 'Topical Gel + Rest/Support', cls: 'Local Anti-inflammatory', target: 'knee_r' as AnchorRef, meshes: ['Femur.r', 'Tibia.r', 'Patella.r'], micro: 'receptor' as MicroIllustrationId, chip: { label: 'Swelling', from: 'Swollen', to: 'Healing' } },
    { id: 'anemia', title: 'Iron-Deficiency Anemia', cat: 'Hematology', prob: 'Reduced hemoglobin oxygen-carrying capacity', med: 'Oral Iron Supplement', cls: 'Hematinic Mineral', target: 'heart' as AnchorRef, meshes: ['Left ventricle', 'Spleen', 'Liver'], micro: 'erythrocyte' as MicroIllustrationId, chip: { label: 'O2 Delivery', from: 'Low', to: 'Improving' } },
    { id: 'thyroid', title: 'Hypothyroidism Support', cat: 'Endocrine', prob: 'Low thyroid hormone metabolic drive', med: 'Thyroid Hormone Tablet', cls: 'Endocrine Replacement', target: 'thyroid' as AnchorRef, meshes: ['Thyroid gland', 'Heart'.replace('Heart', 'Left ventricle')], micro: 'receptor' as MicroIllustrationId, chip: { label: 'Metabolism', from: 'Sluggish', to: 'Balanced' } },
    { id: 'angina', title: 'Angina (Sublingual Nitrate)', cat: 'Cardiovascular', prob: 'Coronary supply-demand mismatch', med: 'Sublingual Nitrate', cls: 'Coronary Vasodilator', target: 'heart' as AnchorRef, meshes: ['Anterior interventricular artery', 'Circumflex artery of heart', 'Left ventricle'], micro: 'erythrocyte' as MicroIllustrationId, chip: { label: 'Coronary Flow', from: 'Restricted', to: 'Dilated' } },
    { id: 'cholesterol', title: 'High Cholesterol (Statin)', cat: 'Cardiovascular', prob: 'Arterial lipid plaque burden', med: 'Statin Tablet', cls: 'HMG-CoA Reductase Inhibitor', target: 'aorta' as AnchorRef, meshes: ['Liver', 'Ascending aorta', 'Abdominal aorta'], micro: 'plaque' as MicroIllustrationId, chip: { label: 'LDL Plaque', from: 'Elevated', to: 'Stabilized' } },
    { id: 'arthritis', title: 'Joint Arthritis', cat: 'Musculoskeletal', prob: 'Chronic synovial joint inflammation', med: 'Anti-inflammatory + Physio', cls: 'Joint Modulator', target: 'knee_r' as AnchorRef, meshes: ['Patella.r', 'Femur.r', 'Rectus femoris muscle.r'], micro: 'receptor' as MicroIllustrationId, chip: { label: 'Stiffness', from: 'High', to: 'Eased' } },
    { id: 'uti', title: 'Urinary Tract Infection (UTI)', cat: 'Urinary', prob: 'Bladder & urethral mucosal irritation', med: 'Urinary Antibiotic + Fluids', cls: 'Antibacterial', target: 'bladder' as AnchorRef, meshes: ['Urinary bladder', 'Urethra'], micro: 'nephron' as MicroIllustrationId, chip: { label: 'Irritation', from: 'Active', to: 'Calm' } },
    { id: 'eye-infection', title: 'Eye Infection / Conjunctivitis', cat: 'Ophthalmology', prob: 'Corneal / conjunctival surface inflammation', med: 'Antibiotic Eye Drops', cls: 'Ophthalmic Drops', target: 'eye_l' as AnchorRef, meshes: ['Cornea.l', 'Optic nerve (II).l'], micro: 'receptor' as MicroIllustrationId, chip: { label: 'Redness', from: 'Irritated', to: 'Clear' } },
    { id: 'insomnia', title: 'Insomnia & Sleep Hygiene', cat: 'Neurology', prob: 'Delayed sleep onset & circadian drift', med: 'Sleep Routine / Melatonin Pathway', cls: 'Circadian Regulator', target: 'brain' as AnchorRef, meshes: ['Hippocampus.l', 'Hippocampus.r', 'Cingulate gyrus (Posteroventral part*).l'], micro: 'synapse' as MicroIllustrationId, chip: { label: 'Sleep Drive', from: 'Alert', to: 'Restful' } },
  ].map((item): TreatmentScript => ({
    id: item.id,
    title: item.title,
    category: item.cat,
    problem: item.prob,
    route: item.id === 'eye-infection' ? 'eye_drops' : item.id === 'angina' ? 'sublingual' : item.id === 'sprain-fracture' ? 'topical' : 'oral',
    medicine: {
      name: item.med,
      class: item.cls,
      mechanism: `Targets ${item.prob.toLowerCase()} safely over its therapeutic window.`,
      onsetMin: item.id === 'angina' ? [2, 5] : [20, 45],
      peakMin: item.id === 'angina' ? 15 : 90,
      durationHr: [4, 12],
      whatYouFeel: `Gradual easing of ${item.prob.toLowerCase()}.`,
      cautions: ['Educational simulation only — consult a doctor or pharmacist before starting any medicine.'],
      seeDoctorIf: ['Symptoms worsen or fail to improve', 'New fever, severe pain, or allergic reaction'],
    },
    pathwayLabels: item.id === 'eye-infection'
      ? ['Eye Surface', 'Cornea', 'Local Tissue']
      : item.id === 'angina'
        ? ['Sublingual Mucosa', 'Venous Return', 'Coronary Arteries']
        : ['Mouth', 'Esophagus', 'Stomach', 'Intestine', 'Bloodstream', item.cat],
    shots: item.id === 'eye-infection' || item.id === 'angina' || item.id === 'sprain-fracture'
      ? makeDirectRouteShots({
          route: item.id === 'eye-infection' ? 'eye_drops' : item.id === 'angina' ? 'sublingual' : 'topical',
          target: item.target,
          targetMeshes: item.meshes,
          openTitle: item.id === 'eye-infection' ? 'Apply Eye Drops' : item.id === 'angina' ? 'Place Under Tongue' : 'Apply Topical Gel',
          openCaption: `${item.med} is applied directly for rapid local absorption.`,
          travelPath: [item.target, 'heart'],
          effectCaption: `${item.med} acts directly on the target tissue to restore calm balance.`,
          calmCaption: 'Target tissue returns to a calm, healthy baseline.',
          chips: [item.chip],
          micro: item.micro,
        })
      : makeOralShots({
          target: item.target,
          targetMeshes: item.meshes,
          symptomTitle: item.title,
          dissolveCaption: 'Dissolves in the stomach and absorbs across the small intestine.',
          bloodCaption: 'Travels via systemic blood vessels to the target organ.',
          effectCaption: `${item.med} calms ${item.prob.toLowerCase()}.`,
          calmCaption: 'Symptoms ease smoothly as the body recovers.',
          chips: [item.chip],
          micro: item.micro,
        }),
    graph: defaultGraph(82),
    precautions: SHARED_PRECAUTIONS.nsaid,
  })),
];
