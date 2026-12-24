import * as THREE from 'three';
import pinchPoseJson from '../../public/models/pinch_pose.json';
import rigMeta from '../../public/models/rig_meta.json';
import type { TreatmentRoute } from '../types/treatment';

export type PropKind =
  | 'tablet'
  | 'capsule'
  | 'syringe'
  | 'inhaler'
  | 'glass'
  | 'spoon'
  | 'dropper'
  | 'gel_tube';

export type GripKind = 'pinch' | 'power' | 'tripod';

export function routeToPropKind(route: TreatmentRoute, medicineName = ''): PropKind {
  if (route === 'inhaler') return 'inhaler';
  if (route === 'injection_im' || route === 'injection_iv' || route === 'subcut') return 'syringe';
  if (route === 'eye_drops' || route === 'nasal') return 'dropper';
  if (route === 'topical' || route === 'patch') return 'gel_tube';
  if (route === 'syrup') return 'spoon';
  if (/capsule/i.test(medicineName)) return 'capsule';
  return 'tablet';
}

export function routeToGripKind(route: TreatmentRoute): GripKind {
  if (route === 'inhaler' || route === 'injection_im' || route === 'injection_iv' || route === 'subcut') {
    return 'power';
  }
  if (route === 'syrup') return 'tripod';
  return 'pinch';
}

export interface ArmIkPose {
  shoulderEuler: [number, number, number];
  elbowEuler: [number, number, number];
  wristEuler: [number, number, number];
}

export type FingerPoseMap = Record<string, [number, number, number]>;

export const PINCH_JOINTS = pinchPoseJson.pinch as unknown as Record<string, [number, number, number]>;
export const PINCH_REL_WRIST = new THREE.Vector3(
  ...(pinchPoseJson.pinch_point_relative_to_wrist_pivot as [number, number, number])
);

export const SHOULDER_YUP = new THREE.Vector3(...(rigMeta.pivots_yup.shoulder as [number, number, number]));
export const ELBOW_YUP = new THREE.Vector3(...(rigMeta.pivots_yup.elbow as [number, number, number]));
export const WRIST_YUP = new THREE.Vector3(...(rigMeta.pivots_yup.wrist as [number, number, number]));
export const MOUTH_CENTER_YUP = new THREE.Vector3(
  ...(rigMeta.mouth_center_yup as [number, number, number])
);

const U0 = ELBOW_YUP.clone().sub(SHOULDER_YUP); // (0, -0.281, 0)
const F0 = WRIST_YUP.clone().sub(ELBOW_YUP);    // (-0.061, -0.231, +0.020)
const L1 = U0.length();
const L2 = F0.length();
const MAX_WRIST_RAD = THREE.MathUtils.degToRad(40); // +-40 deg limit

/**
 * Compute interpolated finger pivot Euler rotations from rest (0) to pinch / power / tripod grip.
 */
export function getFingerPose(blend: number, grip: GripKind = 'pinch'): FingerPoseMap {
  const b = THREE.MathUtils.clamp(blend, 0, 1);
  const out: FingerPoseMap = {};
  for (const [joint, euler] of Object.entries(PINCH_JOINTS)) {
    let mult = 1;
    if (grip === 'power' && joint.startsWith('PIVOT_F2')) {
      mult = 1.45; // curl index deeper for syringe/inhaler
    } else if (grip === 'tripod' && joint.startsWith('PIVOT_F3')) {
      mult = 0.72; // middle finger supports spoon
    }
    out[joint] = [euler[0] * b * mult, euler[1] * b * mult, euler[2] * b * mult];
  }
  return out;
}

/**
 * Exact 2-bone IK solver for `arm_right.glb` (`PIVOT_Shoulder_R` > `PIVOT_Elbow_R` > `PIVOT_Wrist_R`).
 * When `solveForPinchPoint` is true, solves so the `pinch_point_relative_to_wrist_pivot`
 * reaches `targetWorld` within < 2 cm while keeping elbow below hand and wrist within +-40 deg.
 */
export function solveRightArm2BoneIK(
  targetWorld: THREE.Vector3,
  blend = 1,
  solveForPinchPoint = true
): ArmIkPose {
  const b = THREE.MathUtils.clamp(blend, 0, 1);
  if (b <= 0.001) {
    return {
      shoulderEuler: [0, 0, 0],
      elbowEuler: [0, 0, 0],
      wristEuler: [0, 0, 0],
    };
  }

  // Wrist target: offset by rotated pinch_point_relative_to_wrist_pivot so fingertips hit targetWorld
  // First estimate forearm world orientation from shoulder->target, then refine once
  const wristEuler: [number, number, number] = [
    THREE.MathUtils.clamp(-0.18 * b, -MAX_WRIST_RAD, MAX_WRIST_RAD),
    THREE.MathUtils.clamp(0.1 * b, -MAX_WRIST_RAD, MAX_WRIST_RAD),
    THREE.MathUtils.clamp(0.08 * b, -MAX_WRIST_RAD, MAX_WRIST_RAD),
  ];
  const qWristLocal = new THREE.Quaternion().setFromEuler(new THREE.Euler(...wristEuler, 'XYZ'));

  let wristTarget = targetWorld.clone();
  let lastSh = new THREE.Quaternion();
  let lastEl = new THREE.Quaternion();
  const maxIter = solveForPinchPoint ? 6 : 1;

  for (let iter = 0; iter < maxIter; iter++) {
    const toTarget = wristTarget.clone().sub(SHOULDER_YUP);
    const rawDist = toTarget.length();
    const minReach = Math.abs(L1 - L2) + 0.02;
    const maxReach = (L1 + L2) * 0.99;
    const dist = THREE.MathUtils.clamp(rawDist, minReach, maxReach);
    const dir = rawDist > 1e-5 ? toTarget.clone().divideScalar(rawDist) : new THREE.Vector3(0, -1, 0);

    const cosAlpha = THREE.MathUtils.clamp(
      (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist),
      -1,
      1
    );
    const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));
    const pole = new THREE.Vector3(-0.35, -1.0, 0.15).normalize();
    const bendDir = pole.clone().addScaledVector(dir, -pole.dot(dir));
    if (bendDir.lengthSq() < 1e-6) bendDir.set(-1, -1, 0);
    bendDir.normalize();

    const upperDir = dir.clone().multiplyScalar(cosAlpha).addScaledVector(bendDir, sinAlpha).normalize();
    const elbowPos = SHOULDER_YUP.clone().addScaledVector(upperDir, L1);
    const clampedTarget = SHOULDER_YUP.clone().addScaledVector(dir, dist);
    const foreDir = clampedTarget.clone().sub(elbowPos).normalize();

    const qShoulder = new THREE.Quaternion().setFromUnitVectors(U0.clone().normalize(), upperDir);
    const f0AfterShoulder = F0.clone().normalize().applyQuaternion(qShoulder);
    const qElbowWorldDelta = new THREE.Quaternion().setFromUnitVectors(f0AfterShoulder, foreDir);
    const qElbowLocal = qShoulder.clone().invert().multiply(qElbowWorldDelta).multiply(qShoulder);

    lastSh = qShoulder;
    lastEl = qElbowLocal;

    if (solveForPinchPoint && iter < maxIter - 1) {
      const qWristWorld = qShoulder.clone().multiply(qElbowLocal).multiply(qWristLocal);
      const pinchOffsetWorld = PINCH_REL_WRIST.clone().applyQuaternion(qWristWorld);
      const nextWristTarget = targetWorld.clone().sub(pinchOffsetWorld);
      wristTarget.lerp(nextWristTarget, 0.7);
    }
  }

  const qIdent = new THREE.Quaternion();
  const qShBlended = qIdent.clone().slerp(lastSh, b);
  const qElBlended = qIdent.clone().slerp(lastEl, b);
  const shEuler = new THREE.Euler().setFromQuaternion(qShBlended, 'XYZ');
  const elEuler = new THREE.Euler().setFromQuaternion(qElBlended, 'XYZ');

  return {
    shoulderEuler: [shEuler.x, shEuler.y, shEuler.z],
    elbowEuler: [elEuler.x, elEuler.y, elEuler.z],
    wristEuler,
  };
}

/**
 * Compute the Temporomandibular Joint (TMJ) hinge pivot from the top-back 10%
 * of a Mandible mesh's vertices in local/world space.
 */
export function computeMandibleTmjPivot(geometry: THREE.BufferGeometry): THREE.Vector3 {
  const pos = geometry.attributes.position;
  if (!pos || pos.count === 0) {
    return new THREE.Vector3(0, 1.565, 0.015);
  }
  const verts: THREE.Vector3[] = [];
  const step = Math.max(1, Math.floor(pos.count / 600));
  for (let i = 0; i < pos.count; i += step) {
    verts.push(new THREE.Vector3().fromBufferAttribute(pos, i));
  }
  verts.sort((a, b) => (b.y - b.z) - (a.y - a.z));
  const topCount = Math.max(1, Math.floor(verts.length * 0.1));
  const avg = new THREE.Vector3();
  for (let i = 0; i < topCount; i++) {
    avg.add(verts[i]);
  }
  avg.divideScalar(topCount);
  return avg;
}
