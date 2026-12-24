import systemsJson from '../../public/models/systems.json';

export type MuscleRegion =
  | 'Connective Tissue'
  | 'Facial & Neck'
  | 'Chest & Abdomen'
  | 'Back & Spine'
  | 'Shoulder & Arm'
  | 'Forearm & Hand'
  | 'Pelvis & Hip'
  | 'Thigh & Leg'
  | 'Foot';

const CONNECTIVE_RX =
  /linea alba|aponeurosis|fascia|tendon|ligament|retinaculum|sheath|septum|raphe|capsule/i;

export function isConnectiveTissueMesh(name: string): boolean {
  return CONNECTIVE_RX.test(name);
}

export function classifyMuscleRegion(name: string): MuscleRegion {
  if (isConnectiveTissueMesh(name)) return 'Connective Tissue';
  const low = name.toLowerCase();

  if (
    /orbicularis|zygomatic|buccinator|masseter|temporalis|frontalis|occipitalis|platysma|sternocleidomastoid|scalen|digastric|mylohyoid|geniohyoid|omohyoid|sternohyoid|thyrohyoid|nasalis|mentalis|risorius|depressor|levator labii|corrugator|procerus|auricular/i.test(
      low
    )
  ) {
    return 'Facial & Neck';
  }
  if (
    /pectoralis|intercostal|rectus abdominis|oblique|transversus abdominis|serratus anterior|diaphragm|subclavius|pyramidalis/i.test(
      low
    )
  ) {
    return 'Chest & Abdomen';
  }
  if (
    /trapezius|latissimus|rhomboid|erector spinae|iliocostalis|longissimus|spinalis|multifidus|splenius|levator scapulae|serratus posterior|quadratus lumborum|semispinalis|rotatores/i.test(
      low
    )
  ) {
    return 'Back & Spine';
  }
  if (
    /deltoid|supraspinatus|infraspinatus|teres|subscapularis|biceps brachii|triceps brachii|brachialis|coracobrachialis/i.test(
      low
    )
  ) {
    return 'Shoulder & Arm';
  }
  if (
    /brachioradialis|pronator|supinator|flexor carpi|extensor carpi|flexor digitorum.*(superficialis|profundus)|extensor digitorum(?! (brevis|longus))|flexor pollicis|extensor pollicis|palmaris|abductor pollicis|opponens pollicis|lumbrical.*hand|interosse.*hand|thenar|hypothenar|anconeus/i.test(
      low
    )
  ) {
    return 'Forearm & Hand';
  }
  if (
    /gluteus|piriformis|obturator|gemellus|quadratus femoris|iliacus|psoas|tensor fasciae latae|pelvic|coccygeus|levator ani/i.test(
      low
    )
  ) {
    return 'Pelvis & Hip';
  }
  if (
    /foot|hallucis|plantar|digiti minimi.*foot|extensor digitorum brevis|flexor digitorum brevis/i.test(
      low
    )
  ) {
    return 'Foot';
  }
  if (
    /sartorius|rectus femoris|vastus|gracilis|adductor|pectineus|biceps femoris|semitendinosus|semimembranosus|tibialis|fibularis|peroneus|gastrocnemius|soleus|popliteus|plantaris|flexor digitorum longus|extensor digitorum longus/i.test(
      low
    )
  ) {
    return 'Thigh & Leg';
  }
  return 'Back & Spine';
}

export interface MuscleRegistrySummary {
  totalMeshes: number;
  actualMuscles: number;
  connectiveTissue: number;
  leftCount: number;
  rightCount: number;
  byRegion: Record<MuscleRegion, number>;
}

export function getMuscleRegistrySummary(): MuscleRegistrySummary {
  const byRegion: Record<MuscleRegion, number> = {
    'Connective Tissue': 0,
    'Facial & Neck': 0,
    'Chest & Abdomen': 0,
    'Back & Spine': 0,
    'Shoulder & Arm': 0,
    'Forearm & Hand': 0,
    'Pelvis & Hip': 0,
    'Thigh & Leg': 0,
    Foot: 0,
  };

  let actualMuscles = 0;
  let connectiveTissue = 0;
  let leftCount = 0;
  let rightCount = 0;

  for (const name of systemsJson.muscles) {
    const region = classifyMuscleRegion(name);
    byRegion[region] += 1;
    if (region === 'Connective Tissue') connectiveTissue += 1;
    else actualMuscles += 1;
    if (name.endsWith('.l')) leftCount += 1;
    if (name.endsWith('.r')) rightCount += 1;
  }

  return {
    totalMeshes: systemsJson.muscles.length,
    actualMuscles,
    connectiveTissue,
    leftCount,
    rightCount,
    byRegion,
  };
}
