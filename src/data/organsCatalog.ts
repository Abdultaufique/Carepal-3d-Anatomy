export type OrganSystemTag =
  | 'Circulatory'
  | 'Nervous'
  | 'Respiratory'
  | 'Digestive'
  | 'Urinary'
  | 'Sensory'
  | 'Endocrine';

export interface OrganCatalogItem {
  id:
    | 'heart'
    | 'brain'
    | 'lungs'
    | 'liver'
    | 'kidneys'
    | 'stomach'
    | 'pancreas'
    | 'intestine'
    | 'eye'
    | 'bladder'
    | 'thyroid';
  name: string;
  subtitle: string;
  system: OrganSystemTag;
  location: string;
  sizeLabel: string;
  functionSummary: string;
  didYouKnow: string;
  relatedVitals: string[];
  /** Matching mesh name to highlight in full Body 3D when clicking "See in the body" */
  bodyMeshName: string;
  accent: string;
}

export const ORGANS_CATALOG: OrganCatalogItem[] = [
  {
    id: 'heart',
    name: 'Heart',
    subtitle: 'Four-chambered muscular pump',
    system: 'Circulatory',
    location: 'Mediastinum, slightly left of midline behind the sternum',
    sizeLabel: '~12 × 9 × 6 cm (about the size of a closed fist)',
    functionSummary:
      'Continuously circulates oxygenated blood to the body via the aorta and deoxygenated blood to the lungs via the pulmonary trunk.',
    didYouKnow: 'An average adult heart beats roughly 100,000 times per day, pumping around 7,000 liters of blood.',
    relatedVitals: ['Heart Rate (BPM)', 'Blood Pressure', 'HRV'],
    bodyMeshName: 'Left ventricle',
    accent: '#e0634a',
  },
  {
    id: 'brain',
    name: 'Brain',
    subtitle: 'Central command & cognition',
    system: 'Nervous',
    location: 'Cranial cavity inside the skull',
    sizeLabel: '~1,300–1,400 g adult mass (~2% of body weight)',
    functionSummary:
      'Coordinates movement, sensation, memory, emotion, breathing rhythm, temperature regulation, and conscious thought.',
    didYouKnow: 'Despite being ~2% of body weight, the brain consumes about 20% of the body’s oxygen and glucose at rest.',
    relatedVitals: ['Sleep Hours', 'HRV', 'Audio / Hearing'],
    bodyMeshName: 'Cingulate gyrus (Posteroventral part*).l',
    accent: '#c084fc',
  },
  {
    id: 'lungs',
    name: 'Lungs',
    subtitle: 'Alveolar gas-exchange pair',
    system: 'Respiratory',
    location: 'Thoracic cavity flanking the heart inside the rib cage',
    sizeLabel: 'Right lung: 3 lobes; Left lung: 2 lobes (space for heart)',
    functionSummary:
      'Transfers inhaled oxygen into the bloodstream and expels carbon dioxide through millions of microscopic alveoli.',
    didYouKnow: 'If flattened out, the combined surface area of the alveoli would cover roughly a tennis court.',
    relatedVitals: ['Blood Oxygen (SpO2)', 'Respiratory Rate'],
    bodyMeshName: 'Superior lobe of right lung',
    accent: '#38bdf8',
  },
  {
    id: 'liver',
    name: 'Liver',
    subtitle: 'Metabolic & filtration hub',
    system: 'Digestive',
    location: 'Upper right abdomen beneath the diaphragm',
    sizeLabel: '~1.4–1.6 kg (largest internal solid organ)',
    functionSummary:
      'Produces bile for fat digestion, stores glycogen, synthesizes plasma proteins, and metabolizes nutrients and medications.',
    didYouKnow: 'The liver is the only human internal organ capable of significant tissue regeneration.',
    relatedVitals: ['Blood Sugar', 'Body Temperature'],
    bodyMeshName: 'Liver',
    accent: '#b45309',
  },
  {
    id: 'kidneys',
    name: 'Kidneys',
    subtitle: 'Retroperitoneal blood filters',
    system: 'Urinary',
    location: 'Posterior abdomen beside the spine (T12–L3)',
    sizeLabel: '~11 cm long each; right slightly lower than left',
    functionSummary:
      'Filters metabolic waste, balances electrolytes and body fluid volume, and helps regulate blood pressure.',
    didYouKnow: 'Each kidney contains around one million nephrons that filter your blood plasma multiple times a day.',
    relatedVitals: ['Urine Output', 'Blood Pressure'],
    bodyMeshName: 'Kidney.r',
    accent: '#f97316',
  },
  {
    id: 'stomach',
    name: 'Stomach',
    subtitle: 'Acidic muscular digestion sac',
    system: 'Digestive',
    location: 'Upper left abdomen between esophagus and duodenum',
    sizeLabel: 'Expands from ~50 mL empty to ~1 L after a meal',
    functionSummary:
      'Secretes hydrochloric acid and pepsin to break down proteins and dissolves oral tablets before releasing chyme to the duodenum.',
    didYouKnow: 'A thick bicarbonate-rich mucus lining protects the stomach wall from digesting itself.',
    relatedVitals: ['Body Temperature', 'Medications'],
    bodyMeshName: 'Stomach',
    accent: '#fb7185',
  },
  {
    id: 'pancreas',
    name: 'Pancreas',
    subtitle: 'Insulin & enzyme regulator',
    system: 'Digestive',
    location: 'Deep behind the stomach across the upper abdomen',
    sizeLabel: '~15 cm long leaf-shaped gland',
    functionSummary:
      'Endocrine islets secrete insulin and glucagon to control blood glucose; exocrine acini release digestive enzymes.',
    didYouKnow: 'The pancreas is both an endocrine (hormone) and exocrine (digestive) gland.',
    relatedVitals: ['Blood Sugar'],
    bodyMeshName: 'Pancreas',
    accent: '#eab308',
  },
  {
    id: 'intestine',
    name: 'Intestine',
    subtitle: 'Nutrient & water absorption tract',
    system: 'Digestive',
    location: 'Central and lower abdominal cavity',
    sizeLabel: 'Small ~6 m; Large colon ~1.5 m coiled',
    functionSummary:
      'Absorbs digested nutrients and most oral medications across intestinal villi, while the colon reabsorbs water and electrolytes.',
    didYouKnow: 'The intestine hosts trillions of beneficial microbes that aid digestion and immune balance.',
    relatedVitals: ['Hydration', 'Medications'],
    bodyMeshName: 'Jejunum',
    accent: '#f59e0b',
  },
  {
    id: 'eye',
    name: 'Eye',
    subtitle: 'Optical light-sensing sphere',
    system: 'Sensory',
    location: 'Bony orbital cavity of the skull',
    sizeLabel: '~24 mm diameter',
    functionSummary:
      'Cornea and lens focus incoming light onto the retina, converting photons into electrical impulses carried by the optic nerve.',
    didYouKnow: 'The cornea is one of the very few living tissues in the body with no blood vessels.',
    relatedVitals: ['Sleep Hours', 'Screen / Eye Health'],
    bodyMeshName: 'Cornea.l',
    accent: '#06b6d4',
  },
  {
    id: 'bladder',
    name: 'Bladder',
    subtitle: 'Expandable urinary reservoir',
    system: 'Urinary',
    location: 'Pelvic cavity behind the pubic symphysis',
    sizeLabel: 'Comfortably holds ~300–500 mL',
    functionSummary:
      'Collects urine delivered by the left and right ureters and releases it smoothly through the urethra.',
    didYouKnow: 'Stretch receptors in the bladder wall signal the brain long before it reaches full capacity.',
    relatedVitals: ['Urine Output'],
    bodyMeshName: 'Urinary bladder',
    accent: '#38bdf8',
  },
  {
    id: 'thyroid',
    name: 'Thyroid',
    subtitle: 'Butterfly-shaped metabolic gland',
    system: 'Endocrine',
    location: 'Anterior neck just below the larynx',
    sizeLabel: '~5 cm wide across both lobes',
    functionSummary:
      'Produces T3 and T4 hormones that regulate resting metabolic rate, heart rate sensitivity, and body temperature.',
    didYouKnow: 'Tiny parathyroid glands on the back of the thyroid tightly manage calcium levels in the blood.',
    relatedVitals: ['Heart Rate (BPM)', 'Body Temperature'],
    bodyMeshName: 'Thyroid gland',
    accent: '#a78bfa',
  },
];

export const ORGAN_SYSTEM_CARDS: {
  id: OrganSystemTag;
  label: string;
  description: string;
  sampleOrgans: string;
}[] = [
  { id: 'Digestive', label: 'Digestive', description: 'Breaks down food & absorbs nutrients', sampleOrgans: 'Liver, Stomach, Pancreas, Intestine' },
  { id: 'Respiratory', label: 'Respiratory', description: 'Exchanges oxygen & carbon dioxide', sampleOrgans: 'Lungs, Trachea, Bronchi' },
  { id: 'Urinary', label: 'Urinary', description: 'Filters plasma & balances fluids', sampleOrgans: 'Kidneys, Ureters, Bladder' },
  { id: 'Circulatory', label: 'Circulatory', description: 'Pumps oxygenated blood everywhere', sampleOrgans: 'Heart, Aorta, Vessels' },
  { id: 'Nervous', label: 'Nervous', description: 'Coordinates cognition & reflexes', sampleOrgans: 'Brain, Optic Nerve, Cerebellum' },
];
