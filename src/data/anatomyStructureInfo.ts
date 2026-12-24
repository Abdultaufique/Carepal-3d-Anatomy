export type AnatomicalSide = 'Left' | 'Right' | 'Midline';

export interface BoneStructureInfo {
  anatomicalName: string;
  commonName: string;
  side: AnatomicalSide;
  category: 'Axial skeleton' | 'Appendicular skeleton';
  region: string;
  classification: string;
  location: string;
  functions: string[];
  landmarks: string[];
  articulations: string[];
  attachments: string[];
  relationships: string;
  summary: string;
}

const ORDINAL_MAP: Record<string, { num: number; label: string }> = {
  first: { num: 1, label: 'First' },
  second: { num: 2, label: 'Second' },
  third: { num: 3, label: 'Third' },
  fourth: { num: 4, label: 'Fourth' },
  fifth: { num: 5, label: 'Fifth' },
  sixth: { num: 6, label: 'Sixth' },
  seventh: { num: 7, label: 'Seventh' },
  eighth: { num: 8, label: 'Eighth' },
  ninth: { num: 9, label: 'Ninth' },
  tenth: { num: 10, label: 'Tenth' },
  eleventh: { num: 11, label: 'Eleventh' },
  twelfth: { num: 12, label: 'Twelfth' },
};

const DIRECT_ALIASES: Record<string, string> = {
  lung_r: 'Right Lung',
  lung_l: 'Left Lung',
  kidney_r: 'Right Kidney',
  kidney_l: 'Left Kidney',
  ureter_r: 'Right Ureter',
  ureter_l: 'Left Ureter',
  ovary_r: 'Right Ovary',
  ovary_l: 'Left Ovary',
  breast_r: 'Right Mammary Gland',
  breast_l: 'Left Mammary Gland',
  eye_r: 'Right Eye',
  eye_l: 'Left Eye',
  adrenal_r: 'Right Adrenal Gland',
  adrenal_l: 'Left Adrenal Gland',
  fallopian_tubes: 'Fallopian Tubes',
  uterus: 'Uterus',
  vagina: 'Vagina',
  bladder: 'Urinary Bladder',
  bronchi: 'Bronchi',
  larynx: 'Larynx',
  trachea: 'Trachea',
  heart: 'Heart',
  liver: 'Liver',
  stomach: 'Stomach',
  pancreas: 'Pancreas',
  spleen: 'Spleen',
  esophagus: 'Oesophagus',
  small_intestine: 'Small Intestine',
  colon: 'Large Intestine (Colon)',
  gallbladder: 'Gallbladder',
  sternum: 'Sternum',
  pelvis: 'Pelvis',
  skull: 'Skull',
  mandible: 'Mandible',
  teeth: 'Teeth',
  ribs_l: 'Ribs — Left',
  ribs_r: 'Ribs — Right',
  femur_l: 'Femur — Left',
  femur_r: 'Femur — Right',
  patella_l: 'Patella — Left',
  patella_r: 'Patella — Right',
  humerus_l: 'Humerus — Left',
  humerus_r: 'Humerus — Right',
  clavicle_l: 'Clavicle — Left',
  clavicle_r: 'Clavicle — Right',
  scapula_l: 'Scapula — Left',
  scapula_r: 'Scapula — Right',
  forearm_l: 'Forearm (Radius & Ulna) — Left',
  forearm_r: 'Forearm (Radius & Ulna) — Right',
  lower_leg_l: 'Lower Leg (Tibia & Fibula) — Left',
  lower_leg_r: 'Lower Leg (Tibia & Fibula) — Right',
  hand_l: 'Hand Bones — Left',
  hand_r: 'Hand Bones — Right',
  foot_l: 'Foot Bones — Left',
  foot_r: 'Foot Bones — Right',
  spine_cervical: 'Cervical Vertebrae (C1–C7)',
  spine_thoracic: 'Thoracic Vertebrae (T1–T12)',
  spine_lumbar: 'Lumbar Vertebrae (L1–L5)',
};

export function detectAnatomicalSide(meshName: string): AnatomicalSide {
  const low = meshName.toLowerCase();
  if (/\.l\b|_l\b|\bleft\b|@f\.l/i.test(low) || low.endsWith('.l@f')) return 'Left';
  if (/\.r\b|_r\b|\bright\b|@f\.r/i.test(low) || low.endsWith('.r@f')) return 'Right';
  return 'Midline';
}

export function normalizeStructureName(meshName: string): string {
  const clean = meshName.replace(/@f$/i, '').replace(/\.\d{3}$/, '').trim();
  const key = clean.toLowerCase();
  if (DIRECT_ALIASES[key]) return DIRECT_ALIASES[key];

  const side = detectAnatomicalSide(clean);
  const base = clean
    .replace(/\.(l|r)\b/gi, '')
    .replace(/_(l|r)\b/gi, '')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const titled = base.charAt(0).toUpperCase() + base.slice(1);
  return side === 'Midline' ? titled : `${titled} — ${side}`;
}

export function getBoneStructureInfo(meshName: string): BoneStructureInfo | null {
  const clean = meshName.replace(/@f$/i, '').replace(/\.\d{3}$/, '').trim();
  const low = clean.toLowerCase();
  const side = detectAnatomicalSide(clean);
  const sideAdj = side === 'Midline' ? '' : `${side.toLowerCase()} `;

  // Individual Ribs (First..Twelfth rib)
  const ribMatch = low.match(
    /\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)\s+rib\b/i
  );
  if (ribMatch) {
    const ord = ORDINAL_MAP[ribMatch[1].toLowerCase()];
    const n = ord.num;
    const isFloating = n >= 11;
    const isFalse = n >= 8 && n <= 10;
    const classification = isFloating
      ? 'Typical floating rib (atypical short rib)'
      : isFalse
        ? 'False (vertebrochondral) rib'
        : n === 1 || n === 2
          ? 'Atypical true (vertebrosternal) rib'
          : 'Typical true (vertebrosternal) rib';

    const anteriorArticulation = isFloating
      ? 'No anterior costal cartilage attachment to the sternum or costal margin (ends freely in the abdominal wall musculature).'
      : isFalse
        ? `Anteriorly joins the costal cartilage of rib ${n - 1} to form the costal margin.`
        : `Anteriorly articulates with the sternum via its ${n === 1 ? 'first' : 'own'} costal cartilage.`;

    const posteriorArticulation =
      n === 1 || n >= 10
        ? `Head articulates solely with the body of thoracic vertebra T${n}${n <= 10 ? '; tubercle articulates with T' + n + ' transverse process' : ' (no neck tubercle)'}.`
        : `Head articulates with the bodies of T${n - 1} and T${n}; tubercle articulates with the transverse process of T${n}.`;

    return {
      anatomicalName: `Costa ${n} (${side})`,
      commonName: `${ord.label} rib (${side})`,
      side,
      category: 'Axial skeleton',
      region: 'Thoracic cage',
      classification,
      location: `${side} ${n >= 9 ? 'lower ' : n <= 3 ? 'upper ' : ''}thoracic cage`,
      functions: [
        isFloating
          ? 'Contributes to protection of upper abdominal organs (kidneys, spleen/liver).'
          : 'Protects the heart, lungs, and great vessels within the thoracic cage.',
        'Provides origin and insertion for intercostal and abdominal/back muscles.',
        'Participates in respiratory chest-wall expansion and recoil.',
      ],
      landmarks: isFloating
        ? ['Head with single articular facet', 'Short curved shaft', 'Tapered free anterior tip']
        : ['Head with articular facets', 'Neck and tubercle', 'Costal angle and costal groove'],
      articulations: [posteriorArticulation, anteriorArticulation],
      attachments: isFloating
        ? ['External/internal intercostals', 'Quadratus lumborum', 'Diaphragm slips', 'Latissimus dorsi']
        : ['External, internal, and innermost intercostal muscles', 'Serratus anterior / pectoralis (upper ribs)'],
      relationships:
        n >= 11
          ? `Lies posterior to the ${side === 'Left' ? 'left kidney and spleen' : 'right kidney and liver'} and forms the inferior border of the thoracic cage.`
          : 'Borders the intercostal neurovascular bundle running along its inferior costal groove.',
      summary: `The ${sideAdj}${ord.label.toLowerCase()} rib is ${isFloating ? 'a floating rib with no anterior sternal attachment, shielding the upper retroperitoneal organs.' : isFalse ? 'a false rib whose cartilage joins the costal arch.' : 'a true rib connecting the thoracic spine to the sternum.'}`,
    };
  }

  if (/\bribs_[lr]\b|\bribs\b/i.test(low)) {
    return {
      anatomicalName: `Costae (${side})`,
      commonName: `Ribs (${side})`,
      side,
      category: 'Axial skeleton',
      region: 'Thoracic cage',
      classification: 'Curved flat bones (pairs 1–12)',
      location: `${side} thoracic wall`,
      functions: [
        'Forms the protective bony cage around the heart, lungs, and upper abdominal organs.',
        'Elevates and expands during inspiration via intercostal muscle action.',
      ],
      landmarks: ['Heads, necks, tubercles', 'Costal angles', 'Costal grooves'],
      articulations: ['Thoracic vertebrae T1–T12 posteriorly', 'Sternum via costal cartilages anteriorly (ribs 1–10)'],
      attachments: ['Intercostal muscles', 'Diaphragm', 'Serratus anterior', 'Abdominal obliques'],
      relationships: 'Encloses the pleural cavities and superior mediastinum.',
      summary: `The ${sideAdj}ribs form the curved bony framework of the thoracic cage.`,
    };
  }

  if (/sternum|manubrium|xiphoid/i.test(low)) {
    return {
      anatomicalName: 'Sternum',
      commonName: 'Breastbone',
      side: 'Midline',
      category: 'Axial skeleton',
      region: 'Thoracic cage (anterior midline)',
      classification: 'Flat bone (manubrium, body, xiphoid process)',
      location: 'Anterior central chest wall',
      functions: [
        'Protects the heart, ascending aorta, and thymus directly posteriorly.',
        'Anchors the clavicles and the anterior costal cartilages of ribs 1–7.',
      ],
      landmarks: ['Jugular (suprasternal) notch', 'Sternal angle (of Louis)', 'Xiphisternal joint'],
      articulations: ['Clavicles (sternoclavicular joints)', 'Costal cartilages of ribs 1–7'],
      attachments: ['Pectoralis major', 'Sternocleidomastoid', 'Rectus abdominis', 'Diaphragm'],
      relationships: 'Lies directly anterior to the pericardium and great vessels of the superior mediastinum.',
      summary: 'Central anterior chest bone uniting the rib cage and shoulder girdles.',
    };
  }

  if (/costal cartilage/i.test(low)) {
    return {
      anatomicalName: `Cartilago costalis (${side})`,
      commonName: `Costal cartilage (${side})`,
      side,
      category: 'Axial skeleton',
      region: 'Thoracic cage',
      classification: 'Hyaline cartilage bars',
      location: `${side} anterior thoracic wall`,
      functions: ['Connects ribs 1–10 anteriorly to the sternum/costal arch while allowing elastic chest-wall recoil.'],
      landmarks: ['Costochondral junction', 'Sternocostal joints'],
      articulations: ['Anterior rib ends laterally', 'Sternum or adjacent costal cartilage medially'],
      attachments: ['Pectoralis major', 'Internal intercostals', 'Transversus thoracis'],
      relationships: 'Forms the flexible anterior bridge of the rib cage.',
      summary: 'Elastic hyaline cartilage bars giving the thoracic cage mobility during breathing.',
    };
  }

  if (/frontal|parietal|temporal|occipital|sphenoid|ethmoid|maxilla|mandible|zygomatic|nasal|skull|cranium|teeth/i.test(low)) {
    const isMandible = /mandible/i.test(low);
    const isMaxilla = /maxilla/i.test(low);
    const isTeeth = /teeth|incisor|canine|premolar|molar/i.test(low);
    return {
      anatomicalName: clean,
      commonName: isMandible ? 'Lower jawbone' : isMaxilla ? 'Upper jawbone' : isTeeth ? 'Dental arch' : normalizeStructureName(clean),
      side,
      category: 'Axial skeleton',
      region: 'Cranium / Facial skeleton',
      classification: isMandible ? 'Irregular mobile facial bone' : isTeeth ? 'Calcified dental structures' : 'Cranial / facial bone',
      location: isMandible ? 'Inferior facial skeleton' : 'Head and cranial vault',
      functions: isMandible
        ? ['Forms the lower jaw, supports the lower teeth, and articulates at the TMJ for chewing and speech.']
        : isTeeth
          ? ['Mechanical mastication of food and structural support for speech articulation.']
          : ['Protects the brain and sensory organs (eyes, inner ear, olfactory epithelium) and shapes the face.'],
      landmarks: isMandible
        ? ['Condylar process', 'Coronoid process', 'Mandibular angle', 'Mental protuberance']
        : ['Orbital rim', 'Zygomatic arch', 'External acoustic meatus', 'Foramen magnum'],
      articulations: isMandible
        ? ['Temporal bones via bilateral temporomandibular joints (TMJ)']
        : ['Adjacent cranial and facial sutures'],
      attachments: isMandible
        ? ['Masseter', 'Temporalis', 'Medial and lateral pterygoids']
        : ['Temporalis', 'Facial expression muscles', 'Sternocleidomastoid (mastoid)'],
      relationships: 'Houses the brain, oral cavity, nasal cavity, and orbital structures.',
      summary: `Cranial/facial skeletal component (${normalizeStructureName(clean)}) providing neurovascular protection and mastication support.`,
    };
  }

  if (/cervical|thoracic|lumbar|vertebra|atlas|axis|sacrum|coccyx/i.test(low)) {
    const isSacrum = /sacrum/i.test(low);
    const isCoccyx = /coccyx/i.test(low);
    return {
      anatomicalName: clean,
      commonName: normalizeStructureName(clean),
      side: 'Midline',
      category: 'Axial skeleton',
      region: isSacrum || isCoccyx ? 'Pelvic / Caudal spine' : 'Vertebral column',
      classification: 'Irregular bone',
      location: 'Posterior midline axis of the neck/trunk',
      functions: [
        'Supports axial body weight and transmits loads to the pelvis.',
        'Protects the spinal cord and exiting spinal nerve roots within the vertebral canal.',
      ],
      landmarks: isSacrum
        ? ['Sacral promontory', 'Anterior/posterior sacral foramina', 'Auricular surface']
        : ['Vertebral body', 'Spinous process', 'Transverse processes', 'Vertebral foramen'],
      articulations: isSacrum
        ? ['L5 vertebra superiorly', 'Coccyx inferiorly', 'Hip bones at sacroiliac joints']
        : ['Adjacent vertebrae via intervertebral discs and facet joints'],
      attachments: ['Erector spinae', 'Multifidus', 'Trapezius', 'Psoas major (lumbar)'],
      relationships: 'Surrounds the spinal cord and meninges.',
      summary: `Axial spine element supporting posture, trunk mobility, and spinal cord protection.`,
    };
  }

  if (/clavicle|scapula|humerus|radius|ulna|forearm|carpal|metacarpal|phalanx|hand/i.test(low)) {
    const isClavicle = /clavicle/i.test(low);
    const isScapula = /scapula/i.test(low);
    const isHumerus = /humerus/i.test(low);
    return {
      anatomicalName: clean,
      commonName: normalizeStructureName(clean),
      side,
      category: 'Appendicular skeleton',
      region: isClavicle || isScapula ? 'Pectoral (shoulder) girdle' : 'Upper limb',
      classification: isScapula ? 'Flat triangular bone' : 'Long / upper-limb bone',
      location: `${side} upper extremity`,
      functions: [
        isClavicle || isScapula
          ? 'Suspends and stabilizes the upper limb against the axial skeleton while allowing wide shoulder mobility.'
          : 'Provides rigid lever arms and precision grip mechanics for arm, forearm, and hand movement.',
      ],
      landmarks: isHumerus
        ? ['Humeral head', 'Greater/lesser tubercles', 'Deltoid tuberosity', 'Trochlea & capitulum']
        : isScapula
          ? ['Acromion', 'Glenoid cavity', 'Coracoid process', 'Spine of scapula']
          : ['Proximal & distal articular surfaces', 'Shaft'],
      articulations: isHumerus
        ? ['Scapula at glenohumeral joint', 'Radius and ulna at elbow joint']
        : isClavicle
          ? ['Sternum medially (SC joint)', 'Acromion laterally (AC joint)']
          : ['Adjacent upper-limb joints'],
      attachments: ['Deltoid', 'Rotator cuff', 'Biceps/triceps brachii', 'Forearm flexors/extensors'],
      relationships: 'Closely associated with the brachial plexus and brachial/radial/ulnar vessels.',
      summary: `Appendicular upper-limb bone (${normalizeStructureName(clean)}) enabling reach, leverage, and fine manipulation.`,
    };
  }

  if (/hip|ilium|ischium|pubis|pelvis|femur|patella|tibia|fibula|lower_leg|tarsal|metatarsal|foot/i.test(low)) {
    const isPelvis = /hip|ilium|ischium|pubis|pelvis/i.test(low);
    const isFemur = /femur/i.test(low);
    const isPatella = /patella/i.test(low);
    return {
      anatomicalName: clean,
      commonName: normalizeStructureName(clean),
      side,
      category: 'Appendicular skeleton',
      region: isPelvis ? 'Pelvic girdle' : 'Lower limb',
      classification: isPelvis ? 'Irregular pelvic bone' : isPatella ? 'Sesamoid bone' : 'Long / lower-limb weight-bearing bone',
      location: isPelvis ? `${side} pelvis` : `${side} lower extremity`,
      functions: isPelvis
        ? ['Transfers upper-body weight to the femurs, anchors lower-limb muscles, and protects pelvic organs (bladder, uterus/ovaries or prostate).']
        : ['Bears full standing and walking body weight and provides leverage for locomotion.'],
      landmarks: isPelvis
        ? ['Iliac crest', 'Acetabulum', 'Ischial spine & tuberosity', 'Pubic symphysis', 'Pelvic inlet']
        : isFemur
          ? ['Femoral head & neck', 'Greater/lesser trochanters', 'Medial/lateral condyles']
          : ['Tibial plateau / malleoli / tarsal arches'],
      articulations: isPelvis
        ? ['Sacrum (sacroiliac joint)', 'Femoral head (hip joint)', 'Contralateral pubis (pubic symphysis)']
        : isFemur
          ? ['Acetabulum of pelvis proximally', 'Tibia and patella at knee joint distally']
          : ['Adjacent knee, ankle, and foot joints'],
      attachments: ['Gluteal muscles', 'Quadriceps femoris', 'Hamstrings', 'Gastrocnemius & soleus'],
      relationships: isPelvis
        ? 'Surrounds the urinary bladder, distal colon/rectum, and internal reproductive organs.'
        : 'Surrounded by major thigh/leg muscle compartments and femoral/popliteal vessels.',
      summary: `Weight-bearing ${isPelvis ? 'pelvic' : 'lower-limb'} structure (${normalizeStructureName(clean)}) essential for posture and gait.`,
    };
  }

  return null;
}
