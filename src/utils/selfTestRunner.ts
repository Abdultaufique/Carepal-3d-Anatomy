import * as THREE from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EFFECTS_MAP } from '../data/effectsMap';
import { TREATMENT_SCRIPTS } from '../data/treatments';
import { extractSceneAnchors, getAnchor, type MeshAnchor } from './anatomyAnchors';
import { computeMandibleTmjPivot, MOUTH_CENTER_YUP, solveRightArm2BoneIK } from './armIk';
import { canon, restoreNames } from './meshNames';

export interface SelfTestTreatmentResult {
  id: string;
  title: string;
  pass: boolean;
  missingMeshes: string[];
}

export interface SelfTestEffectResult {
  metric: string;
  pass: boolean;
  missingMeshes: string[];
}

export interface SelfTestReport {
  timestamp: string;
  allPass: boolean;
  glbsLoaded: Record<string, { ok: boolean; meshCount: number; error?: string }>;
  propsLoaded: Record<string, { ok: boolean; meshCount: number; error?: string }>;
  totalAnchors: number;
  centerlines: Record<string, number>;
  armIkReachErrorMeters: number;
  armIkPass: boolean;
  mandibleFound: boolean;
  mandibleTmjPivot: [number, number, number] | null;
  treatments: SelfTestTreatmentResult[];
  effectsMap: SelfTestEffectResult[];
}

const BODY_GLBS = [
  'organs',
  'skeleton',
  'vessels',
  'muscles',
  'arm_right',
  'mouth_throat',
  'ear',
  'repro_male',
  'skin',
];

const PROP_NAMES = [
  'tablet',
  'capsule',
  'syringe',
  'inhaler',
  'glass',
  'spoon',
  'dropper',
  'gel_tube',
];

export async function runCarePalSelfTest(): Promise<SelfTestReport> {
  const draco = new DRACOLoader();
  draco.setDecoderPath('/draco/');
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);

  const glbsLoaded: SelfTestReport['glbsLoaded'] = {};
  const propsLoaded: SelfTestReport['propsLoaded'] = {};
  const allAnchors: Record<string, MeshAnchor> = {};
  const loadedCanonMeshes = new Set<string>();

  let armScene: THREE.Object3D | null = null;
  let mouthScene: THREE.Object3D | null = null;

  for (const sys of BODY_GLBS) {
    try {
      const gltf = await loader.loadAsync(`/models/${sys}.glb`);
      restoreNames(gltf.scene);
      let count = 0;
      gltf.scene.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          count += 1;
          if (o.name) loadedCanonMeshes.add(canon(o.name));
        }
      });
      Object.assign(allAnchors, extractSceneAnchors(gltf.scene, 8));
      glbsLoaded[sys] = { ok: true, meshCount: count };
      if (sys === 'arm_right') armScene = gltf.scene;
      if (sys === 'mouth_throat') mouthScene = gltf.scene;
    } catch (err) {
      glbsLoaded[sys] = {
        ok: false,
        meshCount: 0,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  for (const prop of PROP_NAMES) {
    try {
      const gltf = await loader.loadAsync(`/models/props/prop_${prop}.glb`);
      restoreNames(gltf.scene);
      let count = 0;
      gltf.scene.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) count += 1;
      });
      propsLoaded[prop] = { ok: count > 0, meshCount: count };
    } catch (err) {
      propsLoaded[prop] = {
        ok: false,
        meshCount: 0,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  draco.dispose();

  // Check centerline point counts
  const centerlineTargets = ['Oesophagus', 'Ureter.r', 'Ureter.l', 'Urethra', 'Ascending aorta'];
  const centerlines: Record<string, number> = {};
  for (const name of centerlineTargets) {
    centerlines[name] = getAnchor(allAnchors, name)?.centerline.length ?? 0;
  }

  // Check Arm 2-bone IK reach error
  let armIkReachErrorMeters = 999;
  if (armScene) {
    const pose = solveRightArm2BoneIK(MOUTH_CENTER_YUP, 1);
    const sh = armScene.getObjectByName('PIVOT_Shoulder_R');
    const el = armScene.getObjectByName('PIVOT_Elbow_R');
    const wr = armScene.getObjectByName('PIVOT_Wrist_R');
    if (sh && el && wr) {
      sh.rotation.set(...pose.shoulderEuler);
      el.rotation.set(...pose.elbowEuler);
      wr.rotation.set(...pose.wristEuler);
      armScene.updateMatrixWorld(true);
      const wristWorld = new THREE.Vector3();
      wr.getWorldPosition(wristWorld);
      armIkReachErrorMeters = Number(wristWorld.distanceTo(MOUTH_CENTER_YUP).toFixed(4));
    }
  }
  const armIkPass = armIkReachErrorMeters < 0.08;

  // Check Mandible TMJ pivot
  let mandibleFound = false;
  let mandibleTmjPivot: [number, number, number] | null = null;
  if (mouthScene) {
    const mandible = mouthScene.getObjectByName('Mandible') as THREE.Mesh | undefined;
    if (mandible && mandible.geometry) {
      mandibleFound = true;
      const p = computeMandibleTmjPivot(mandible.geometry);
      mandibleTmjPivot = [
        Number(p.x.toFixed(4)),
        Number(p.y.toFixed(4)),
        Number(p.z.toFixed(4)),
      ];
    }
  }

  // Check all 25 treatments
  const treatments: SelfTestTreatmentResult[] = TREATMENT_SCRIPTS.map((script) => {
    const missing: string[] = [];
    for (const shot of script.shots) {
      for (const eff of shot.effects ?? []) {
        for (const m of eff.meshes) {
          if (!loadedCanonMeshes.has(canon(m))) missing.push(m);
        }
      }
    }
    for (const p of script.precautions) {
      for (const eff of p.shot.effects ?? []) {
        for (const m of eff.meshes) {
          if (!loadedCanonMeshes.has(canon(m))) missing.push(m);
        }
      }
    }
    return {
      id: script.id,
      title: script.title,
      pass: missing.length === 0,
      missingMeshes: [...new Set(missing)],
    };
  });

  // Check EFFECTS_MAP
  const effectsMap: SelfTestEffectResult[] = Object.entries(EFFECTS_MAP).map(([metric, spec]) => {
    const missing: string[] = [];
    for (const m of spec?.organMeshNames ?? []) {
      if (!loadedCanonMeshes.has(canon(m))) missing.push(m);
    }
    return {
      metric,
      pass: missing.length === 0,
      missingMeshes: missing,
    };
  });

  const allPass =
    Object.values(glbsLoaded).every((g) => g.ok) &&
    Object.values(propsLoaded).every((p) => p.ok) &&
    Object.values(centerlines).every((c) => c >= 3) &&
    armIkPass &&
    mandibleFound &&
    treatments.every((t) => t.pass) &&
    effectsMap.every((e) => e.pass);

  return {
    timestamp: new Date().toISOString(),
    allPass,
    glbsLoaded,
    propsLoaded,
    totalAnchors: Object.keys(allAnchors).length,
    centerlines,
    armIkReachErrorMeters,
    armIkPass,
    mandibleFound,
    mandibleTmjPivot,
    treatments,
    effectsMap,
  };
}

declare global {
  interface Window {
    __carepalSelfTest?: () => Promise<SelfTestReport>;
  }
}

if (typeof window !== 'undefined') {
  window.__carepalSelfTest = runCarePalSelfTest;
}
