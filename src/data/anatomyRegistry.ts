import systemsJson from '../../public/models/systems.json';
import { canon } from '../utils/meshNames';
import { isConnectiveTissueMesh } from './muscleRegistry';

export type AnatomicalCategory =
  | 'organ'
  | 'muscle'
  | 'connective'
  | 'bone'
  | 'artery'
  | 'vein'
  | 'nerve'
  | 'skin';

/**
 * Verified whitelist of selectable internal organ meshes from public/models/systems.json (organs + ear).
 * Excludes reproductive ducts, connective tissue, vessels, bones, and skeletal muscles.
 */
const EXCLUDED_FROM_ORGAN_WHITELIST = new Set(
  ['Ductus deferens.l', 'Ductus deferens.r', 'Ejaculatory duct.l', 'Ejaculatory duct.r'].map(canon)
);

const FEMALE_ORGAN_NAMES = [
  'breast.l@f',
  'breast.r@f',
  'bronchi@f',
  'cervix@f',
  'colon@f',
  'duodenum@f',
  'epiglottis@f',
  'gallbladder@f',
  'kidney.l@f',
  'kidney.r@f',
  'liver@f',
  'lungs@f',
  'mammary-gland.l@f',
  'mammary-gland.r@f',
  'ovary.l@f',
  'ovary.r@f',
  'pancreas@f',
  'pineal-gland@f',
  'small-intestine@f',
  'spleen@f',
  'thymus@f',
  'tonsils.l@f',
  'tonsils.r@f',
  'trachea@f',
  'ureter.l@f',
  'ureter.r@f',
  'urinary-bladder@f',
  'uterine-tube.l@f',
  'uterine-tube.r@f',
  'uterus@f',
  'vagina@f',
  'vermiform-appendix@f',
  // Open Anatomy 3D female organ names
  'lung_r',
  'lung_l',
  'brain',
  'heart',
  'liver',
  'appendix',
  'colon',
  'cerebellum',
  'eye_l',
  'eye_r',
  'gallbladder',
  'larynx',
  'small_intestine',
  'esophagus',
  'adrenal_l',
  'adrenal_r',
  'tongue',
  'brainstem',
  'pharynx',
  'kidney_l',
  'kidney_r',
  'thymus',
  'bronchi',
  'salivary_glands',
  'ureter_l',
  'ureter_r',
  'pancreas',
  'pituitary',
  'spleen',
  'stomach',
  'trachea',
  'bladder',
  'breast_l',
  'breast_r',
  'uterus',
  'ovary_l',
  'ovary_r',
  'fallopian_tubes',
  'vagina',
  'diaphragm',
];

export const VERIFIED_INTERNAL_ORGAN_SET: Set<string> = new Set(
  [...systemsJson.organs, ...systemsJson.ear, ...FEMALE_ORGAN_NAMES]
    .filter((name) => !EXCLUDED_FROM_ORGAN_WHITELIST.has(canon(name)))
    .map(canon)
);

export function isVerifiedInternalOrgan(meshName: string): boolean {
  return VERIFIED_INTERNAL_ORGAN_SET.has(canon(meshName));
}

export function classifyAnatomicalStructure(
  meshName: string,
  systemId: string
): AnatomicalCategory {
  if (systemId === 'skin') return 'skin';
  if (systemId === 'skeleton') return 'bone';
  if (systemId === 'nervous') return 'nerve';
  if (systemId === 'vessels') {
    return /vein|vena|venous|sinus/i.test(meshName) ? 'vein' : 'artery';
  }
  if (systemId === 'muscles') {
    return isConnectiveTissueMesh(meshName) ? 'connective' : 'muscle';
  }
  if (systemId === 'arm_right') {
    if (/humerus|radius|ulna|bone|phalanx|carpal|metacarpal/i.test(meshName)) return 'bone';
    if (/artery|arch|anastomosis/i.test(meshName)) return 'artery';
    if (/vein|venous/i.test(meshName)) return 'vein';
    if (/nerve|cutaneous/i.test(meshName)) return 'nerve';
    return isConnectiveTissueMesh(meshName) ? 'connective' : 'muscle';
  }
  if (systemId === 'organs' || systemId === 'ear') {
    return 'organ';
  }
  if (/mandible|canine/i.test(meshName)) return 'bone';
  return 'organ';
}
