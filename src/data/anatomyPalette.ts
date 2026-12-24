import * as THREE from 'three';
import type { ZSystemId } from '../stores/useExplorerStore';
import { classifyMuscleRegion, isConnectiveTissueMesh } from './muscleRegistry';

/**
 * Deterministic small hash in [0, 1) so adjacent muscle bellies get subtle,
 * realistic tonal variation without looking noisy or cartoonish.
 */
function nameHash01(name: string): number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

/**
 * Realistic medical-atlas color palette per anatomical system and organ.
 * Never returns neon/cartoon colors; always returns a fresh THREE.Color.
 */
export function resolveAnatomicalColor(
  meshName: string,
  systemId: ZSystemId,
  fallbackColor?: THREE.Color
): THREE.Color {
  const low = meshName.toLowerCase();

  if (systemId === 'skin') {
    return new THREE.Color('#DFB497');
  }

  if (systemId === 'skeleton') {
    if (/canine|incisor|molar|premolar/i.test(low)) {
      return new THREE.Color('#F5F2EA'); // Natural dental enamel
    }
    if (/cartilage|meniscus|disc|symphysis/i.test(low)) {
      return new THREE.Color('#CFC6B2');
    }
    return new THREE.Color('#DDD4C1');
  }

  if (systemId === 'vessels') {
    if (/vein|vena|venous|sinus/i.test(low)) {
      return new THREE.Color('#2D58A8');
    }
    return new THREE.Color('#B8292F');
  }

  if (systemId === 'nervous') {
    if (/gyrus|sulcus|cerebell|cortex|brainstem|pons|medulla/i.test(low)) {
      return new THREE.Color('#E2CC8F');
    }
    return new THREE.Color('#D8B24C');
  }

  if (systemId === 'muscles' || systemId === 'arm_right') {
    if (isConnectiveTissueMesh(meshName)) {
      return new THREE.Color('#C8A79B');
    }
    if (systemId === 'arm_right') {
      if (/humerus|radius|ulna|bone|phalanx|carpal|metacarpal/i.test(low)) {
        return new THREE.Color('#ebe2cf');
      }
      if (/artery|arch|anastomosis/i.test(low)) return new THREE.Color('#a81c22');
      if (/vein|venous/i.test(low)) return new THREE.Color('#234894');
      if (/nerve|cutaneous/i.test(low)) return new THREE.Color('#d4a638');
    }

    const region = classifyMuscleRegion(meshName);
    const baseHex =
      region === 'Chest & Abdomen' || region === 'Shoulder & Arm'
        ? '#9b2c2c'
        : region === 'Back & Spine' || region === 'Pelvis & Hip'
          ? '#8a2520'
          : '#922926';
    const col = new THREE.Color(baseHex);
    const shift = (nameHash01(meshName) - 0.5) * 0.09;
    col.offsetHSL(0, 0, shift);
    return col;
  }

  if (systemId === 'organs') {
    if (/ventricle|atrium|heart/i.test(low)) return new THREE.Color('#A83E42');
    if (/lobe of .*lung|lungs|lung_/i.test(low)) return new THREE.Color('#E9A3A8');
    if (/trachea|bronch/i.test(low)) return new THREE.Color('#DFB6BA');
    if (/liver|bile duct/i.test(low)) return new THREE.Color('#864536');
    if (/gallbladder/i.test(low)) return new THREE.Color('#89934F');
    if (/stomach/i.test(low)) return new THREE.Color('#D58D91');
    if (/oesophagus|esophagus/i.test(low)) return new THREE.Color('#C47E82');
    if (/pancreas|pancreatic/i.test(low)) return new THREE.Color('#C5A06C');
    if (/kidney|renal pelvis/i.test(low)) return new THREE.Color('#984D47');
    if (/ureter/i.test(low)) return new THREE.Color('#D2A898');
    if (/duodenum|jejunum|ileum|small-intestine|small_intestine/i.test(low)) return new THREE.Color('#E7A19D');
    if (/colon|appendix|cecum|rectum/i.test(low)) return new THREE.Color('#C9827E');
    if (/bladder|urethra/i.test(low)) return new THREE.Color('#D7A0A0');
    if (/uterus|cervix|vagina|uterine-tube|fallopian/i.test(low)) return new THREE.Color('#C86D7A');
    if (/ovary/i.test(low)) return new THREE.Color('#E3B898');
    if (/breast|mammary/i.test(low)) return new THREE.Color('#DFB497');
    if (/spleen/i.test(low)) return new THREE.Color('#78445A');
    if (/thyroid|thymus/i.test(low)) return new THREE.Color('#C46F6D');
    if (/suprarenal|adrenal/i.test(low)) return new THREE.Color('#C99D5E');
    if (/brain|cerebellum|brainstem|pituitary/i.test(low)) return new THREE.Color('#E2CC8F');
    if (/eye_/i.test(low)) return new THREE.Color('#E2E8F0');
    if (/tongue|pharynx|larynx|salivary/i.test(low)) return new THREE.Color('#C98785');
  }

  if (systemId === 'mouth_throat') {
    if (/canine|incisor|molar|premolar/i.test(low)) return new THREE.Color('#F5F2EA');
    if (/mandible/i.test(low)) return new THREE.Color('#DDD4C1');
    if (/gingiva/i.test(low)) return new THREE.Color('#D6868B');
    if (/tongue/i.test(low)) return new THREE.Color('#C76B70');
    if (/gland|duct/i.test(low)) return new THREE.Color('#D6A87C');
    return new THREE.Color('#C98785');
  }

  if (systemId === 'ear') {
    return new THREE.Color('#d6b89c');
  }

  return fallbackColor ? fallbackColor.clone() : new THREE.Color('#CBD5E1');
}
