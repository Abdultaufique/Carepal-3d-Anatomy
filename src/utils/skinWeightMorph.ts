import * as THREE from 'three';
import { computeBmi } from './assessmentEvaluator';

export interface RegionalMorphInfluences {
  abdomenWaist: number;
  hipsThighs: number;
  chestArms: number;
}

/**
 * Compute normalized morph-target influence in [-0.35, 1.0] from height & weight.
 * Reference baseline is BMI 22.5 (e.g., ~65 kg at 170 cm -> ~0.0).
 */
export function computeWeightMorphInfluence(heightCm: number, weightKg: number): number {
  const bmi = computeBmi(heightCm, weightKg);
  if (bmi <= 0) return 0;
  if (bmi <= 22.5) {
    const t = (bmi - 22.5) / 5.5;
    return Number(Math.max(-0.35, Math.min(0, t * 0.35)).toFixed(3));
  }
  const t = (bmi - 22.5) / 20.0;
  return Number(Math.max(0, Math.min(1.0, t)).toFixed(3));
}

function clampMorph(v: number): number {
  return Number(Math.max(-0.35, Math.min(1.0, v)).toFixed(3));
}

/**
 * Compute 3 regional morph influences using height & weight, refined by optional
 * validated waist/hip/chest circumferences when entered (never invented when null).
 */
export function computeRegionalMorphInfluences(input: {
  heightCm: number;
  weightKg: number;
  waistCm?: number | null;
  hipCm?: number | null;
  chestCm?: number | null;
}): RegionalMorphInfluences {
  const base = computeWeightMorphInfluence(input.heightCm, input.weightKg);

  const abdomenWaist =
    input.waistCm !== undefined && input.waistCm !== null && Number.isFinite(input.waistCm)
      ? clampMorph((input.waistCm - 82) / 38)
      : base;

  const hipsThighs =
    input.hipCm !== undefined && input.hipCm !== null && Number.isFinite(input.hipCm)
      ? clampMorph((input.hipCm - 96) / 36)
      : base;

  const chestArms =
    input.chestCm !== undefined && input.chestCm !== null && Number.isFinite(input.chestCm)
      ? clampMorph((input.chestCm - 96) / 34)
      : base;

  return { abdomenWaist, hipsThighs, chestArms };
}

function smoothWindow(x: number, edge0: number, peak0: number, peak1: number, edge1: number): number {
  if (x <= edge0 || x >= edge1) return 0;
  if (x < peak0) return THREE.MathUtils.smoothstep(x, edge0, peak0);
  if (x > peak1) return 1 - THREE.MathUtils.smoothstep(x, peak1, edge1);
  return 1;
}

/**
 * Build 3 anatomically regionalized relative soft-tissue morph targets on the cloned skin.glb geometry:
 * [0] abdomen_waist, [1] hips_thighs, [2] chest_arms.
 * Uses relative deltas (morphTargetsRelative = true) and evaluates vertex coordinates in world space
 * via `worldOffset` so pivot recentering never shifts the anatomical regions.
 * Leaves head/neck (y >= 1.43), hands, and lower legs/feet (y <= 0.43) untouched.
 */
export function buildSkinWeightMorphTarget(
  geometry: THREE.BufferGeometry,
  worldOffset?: THREE.Vector3
): void {
  if (geometry.userData.weightMorphBuilt) return;
  const pos = geometry.attributes.position as THREE.BufferAttribute | undefined;
  if (!pos || pos.count === 0) return;

  if (!geometry.attributes.normal) {
    geometry.computeVertexNormals();
  }
  const norm = geometry.attributes.normal as THREE.BufferAttribute;

  const ox = worldOffset?.x ?? 0;
  const oy = worldOffset?.y ?? 0;
  const oz = worldOffset?.z ?? 0;

  const abdArr = new Float32Array(pos.count * 3);
  const hipArr = new Float32Array(pos.count * 3);
  const chestArr = new Float32Array(pos.count * 3);

  const v = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    n.fromBufferAttribute(norm, i);

    const wx = v.x + ox;
    const wy = v.y + oy;
    const wz = v.z + oz;

    let abdDx = 0;
    let abdDz = 0;
    let hipDx = 0;
    let hipDz = 0;
    let chestDx = 0;
    let chestDz = 0;

    if (wy > 0.43 && wy < 1.43) {
      const absX = Math.abs(wx);
      const xzLen = Math.hypot(n.x, n.z) || 1;
      const nx = n.x / xzLen;
      const nz = n.z / xzLen;

      if (absX < 0.205) {
        // [0] Abdomen / Waist (0.85..1.24)
        const abdW = smoothWindow(wy, 0.85, 0.96, 1.12, 1.24);
        if (abdW > 0) {
          const anteriorBias = wz >= -0.02 ? 1.0 : 0.42;
          const mag = 0.092 * abdW * anteriorBias;
          abdDx = nx * mag;
          abdDz = nz * mag;
        }

        // [1] Pelvis / Hips / Gluteal (0.72..0.98)
        const hipW = smoothWindow(wy, 0.72, 0.80, 0.90, 0.98);
        if (hipW > 0) {
          const mag = 0.068 * hipW;
          hipDx = nx * mag;
          hipDz = nz * mag;
        }

        // [2] Chest / Pectoral (1.14..1.40)
        const chestW = smoothWindow(wy, 1.14, 1.22, 1.30, 1.40);
        if (chestW > 0) {
          const mag = 0.046 * chestW;
          chestDx = nx * mag;
          chestDz = nz * mag;
        }
      }

      // [1] Thighs (0.44..0.82)
      if (wy >= 0.44 && wy <= 0.82 && absX > 0.015 && absX < 0.22) {
        const thighW = smoothWindow(wy, 0.44, 0.54, 0.74, 0.82);
        const legCenterX = wx >= 0 ? 0.095 : -0.095;
        const rx = wx - legCenterX;
        const rz = wz;
        const rLen = Math.hypot(rx, rz) || 1;
        const mag = 0.048 * thighW;
        hipDx += (rx / rLen) * mag;
        hipDz += (rz / rLen) * mag;
      }

      // [2] Upper Arms (1.04..1.38, |x| >= 0.175)
      if (wy >= 1.04 && wy <= 1.38 && absX >= 0.175) {
        const armW = smoothWindow(wy, 1.04, 1.12, 1.28, 1.38);
        const armCenterX = wx >= 0 ? 0.215 : -0.215;
        const rx = wx - armCenterX;
        const rz = wz + 0.015;
        const rLen = Math.hypot(rx, rz) || 1;
        const mag = 0.032 * armW;
        chestDx += (rx / rLen) * mag;
        chestDz += (rz / rLen) * mag;
      }
    }

    const idx = i * 3;
    abdArr[idx] = abdDx;
    abdArr[idx + 1] = 0;
    abdArr[idx + 2] = abdDz;

    hipArr[idx] = hipDx;
    hipArr[idx + 1] = 0;
    hipArr[idx + 2] = hipDz;

    chestArr[idx] = chestDx;
    chestArr[idx + 1] = 0;
    chestArr[idx + 2] = chestDz;
  }

  const a0 = new THREE.Float32BufferAttribute(abdArr, 3);
  a0.name = 'abdomen_waist';
  const a1 = new THREE.Float32BufferAttribute(hipArr, 3);
  a1.name = 'hips_thighs';
  const a2 = new THREE.Float32BufferAttribute(chestArr, 3);
  a2.name = 'chest_arms';

  geometry.morphTargetsRelative = true;
  geometry.morphAttributes.position = [a0, a1, a2];
  geometry.userData.weightMorphBuilt = true;
}
