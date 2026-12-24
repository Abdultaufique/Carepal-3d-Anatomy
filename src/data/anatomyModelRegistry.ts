import type { PatientSex } from '../types';
import type { ZSystemId } from '../stores/useExplorerStore';

export type ModelCompletenessStatus = 'available' | 'partial' | 'missing';

export interface AnatomySystemAssetSpec {
  url: string | null;
  status: ModelCompletenessStatus;
  notes?: string;
}

export interface AnatomyModelSpec {
  id: 'male-adult' | 'female-adult';
  label: string;
  sex: 'male' | 'female';
  completeness: ModelCompletenessStatus;
  coordinateSystem: 'Y-up meters, ~1.70m reference';
  license: string;
  attribution: string;
  systems: Record<ZSystemId | 'repro_female', AnatomySystemAssetSpec>;
  missingRequiredSystems: string[];
}

const FEMALE_OPEN_ANATOMY_URL = '/models/female/anatomy-female.glb';

export const ANATOMY_MODEL_REGISTRY: Record<'male-adult' | 'female-adult', AnatomyModelSpec> = {
  'male-adult': {
    id: 'male-adult',
    label: 'Male Reference Anatomy',
    sex: 'male',
    completeness: 'available',
    coordinateSystem: 'Y-up meters, ~1.70m reference',
    license: 'CC BY-SA 4.0',
    attribution: 'Z-Anatomy (CC BY-SA 4.0)',
    systems: {
      skin: {
        url: '/models/skin.glb',
        status: 'available',
        notes: 'Z-Anatomy male external skin shell (18,228 verts, 36,412 tris)',
      },
      skeleton: {
        url: '/models/skeleton.glb',
        status: 'available',
        notes: 'Z-Anatomy male skeleton (241 meshes, male pelvis & skull)',
      },
      muscles: {
        url: '/models/muscles.glb',
        status: 'available',
        notes: 'Z-Anatomy male muscular system (439 meshes)',
      },
      organs: { url: '/models/organs.glb', status: 'available' },
      vessels: { url: '/models/vessels.glb', status: 'available' },
      nervous: { url: '/models/nervous.glb', status: 'available' },
      mouth_throat: { url: '/models/mouth_throat.glb', status: 'available' },
      ear: { url: '/models/ear.glb', status: 'available' },
      arm_right: { url: '/models/arm_right.glb', status: 'available' },
      repro_male: { url: '/models/repro_male.glb', status: 'available' },
      repro_female: { url: null, status: 'missing', notes: 'Male reference model' },
    },
    missingRequiredSystems: [],
  },
  'female-adult': {
    id: 'female-adult',
    label: 'Female Reference Anatomy',
    sex: 'female',
    completeness: 'available',
    coordinateSystem: 'Y-up meters, ~1.70m reference',
    license: 'CC BY 4.0',
    attribution:
      'Open Anatomy 3D (CC BY 4.0) + BoneHub Visible Human Female CT Skeleton (CC BY 4.0)',
    systems: {
      skin: {
        url: FEMALE_OPEN_ANATOMY_URL,
        status: 'available',
        notes: 'Open Anatomy 3D female external skin (32,109 verts, 64,214 tris, female chest/torso/hips)',
      },
      skeleton: {
        url: '/models/female/bonehub-skeleton.glb',
        status: 'available',
        notes: 'BoneHub Visible Human Female CT-derived skeleton (135 bones, 1,955,540 tris, female pelvis & skull)',
      },
      muscles: {
        url: FEMALE_OPEN_ANATOMY_URL,
        status: 'partial',
        notes:
          'Open Anatomy 3D muscle meshes share the Open Anatomy base geometry; no separate female-specific muscle GLB is available in the bundle',
      },
      organs: { url: FEMALE_OPEN_ANATOMY_URL, status: 'available' },
      vessels: { url: FEMALE_OPEN_ANATOMY_URL, status: 'available' },
      nervous: { url: FEMALE_OPEN_ANATOMY_URL, status: 'available' },
      mouth_throat: { url: FEMALE_OPEN_ANATOMY_URL, status: 'available' },
      ear: { url: null, status: 'missing', notes: 'Not separated in Open Anatomy 3D female bundle' },
      arm_right: { url: FEMALE_OPEN_ANATOMY_URL, status: 'available' },
      repro_male: { url: null, status: 'missing', notes: 'Not applicable to female model' },
      repro_female: {
        url: FEMALE_OPEN_ANATOMY_URL,
        status: 'available',
        notes: 'uterus, ovary_l, ovary_r, fallopian_tubes, vagina, breast_l, breast_r',
      },
    },
    missingRequiredSystems: [],
  },
};

export function getAnatomyModelSpec(sex: PatientSex | undefined): AnatomyModelSpec {
  if (sex === 'female') return ANATOMY_MODEL_REGISTRY['female-adult'];
  return ANATOMY_MODEL_REGISTRY['male-adult'];
}
