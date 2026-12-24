import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  computeMandibleTmjPivot,
  ELBOW_YUP,
  getFingerPose,
  MOUTH_CENTER_YUP,
  PINCH_REL_WRIST,
  SHOULDER_YUP,
  solveRightArm2BoneIK,
  WRIST_YUP,
} from './armIk';

describe('armIk, pinch_pose & TMJ jaw hinge', () => {
  it('returns identity rotations for arm and fingers at t=0 (blend=0)', () => {
    const rest = solveRightArm2BoneIK(MOUTH_CENTER_YUP, 0);
    expect(rest.shoulderEuler).toEqual([0, 0, 0]);
    expect(rest.elbowEuler).toEqual([0, 0, 0]);
    expect(rest.wristEuler).toEqual([0, 0, 0]);

    const fingersRest = getFingerPose(0, 'pinch');
    for (const euler of Object.values(fingersRest)) {
      expect(euler.map((v) => Math.abs(v))).toEqual([0, 0, 0]);
    }
  });

  it('places pinch point within < 2cm of mouth center with elbow below wrist, wrist <= 40deg, and no NaNs', () => {
    const pose = solveRightArm2BoneIK(MOUTH_CENTER_YUP, 1, true);
    for (const v of [...pose.shoulderEuler, ...pose.elbowEuler, ...pose.wristEuler]) {
      expect(Number.isFinite(v)).toBe(true);
    }
    const maxWristRad = THREE.MathUtils.degToRad(40.1);
    for (const w of pose.wristEuler) {
      expect(Math.abs(w)).toBeLessThanOrEqual(maxWristRad);
    }

    const sh = new THREE.Object3D();
    sh.position.copy(SHOULDER_YUP);
    sh.rotation.set(...pose.shoulderEuler);

    const el = new THREE.Object3D();
    el.position.copy(ELBOW_YUP.clone().sub(SHOULDER_YUP));
    el.rotation.set(...pose.elbowEuler);

    const wr = new THREE.Object3D();
    wr.position.copy(WRIST_YUP.clone().sub(ELBOW_YUP));
    wr.rotation.set(...pose.wristEuler);

    sh.add(el);
    el.add(wr);
    sh.updateMatrixWorld(true);

    const elbowWorld = new THREE.Vector3();
    const wristWorld = new THREE.Vector3();
    el.getWorldPosition(elbowWorld);
    wr.getWorldPosition(wristWorld);
    const pinchWorld = wr.localToWorld(PINCH_REL_WRIST.clone());

    expect(pinchWorld.distanceTo(MOUTH_CENTER_YUP)).toBeLessThan(0.02);
    expect(elbowWorld.y).toBeLessThan(wristWorld.y);
  });

  it('computes TMJ pivot from the top-back vertices of a Mandible geometry', () => {
    const geo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    geo.translate(0, 1.5, 0.02);
    const pivot = computeMandibleTmjPivot(geo);
    expect(pivot.y).toBeGreaterThan(1.52);
    expect(pivot.z).toBeLessThan(0.02);
  });
});
