import * as THREE from 'three';

const TENDON_COLOR = new THREE.Color('#DDD3C5');

/**
 * Adds a realistic anatomical tendon-to-belly vertex-color gradient on Z-Anatomy
 * skeletal muscle geometries:
 * - Central muscle belly: rich anatomical muscle color with subtle longitudinal fiber shading
 * - Origin & insertion ends (near shoulder/elbow/wrist/knee/ankle): smooth blend toward pale
 *   pearlescent tendon (#DDD3C5) so individual muscles visibly taper into their attachments.
 */
export function enhanceMuscleTendonColors(
  geometry: THREE.BufferGeometry,
  meshName: string,
  bellyColor: THREE.Color
): void {
  if (geometry.userData.muscleEnhanced) return;
  const pos = geometry.attributes.position as THREE.BufferAttribute | undefined;
  if (!pos || pos.count === 0) return;

  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  if (!bb) return;

  const dx = bb.max.x - bb.min.x;
  const dy = bb.max.y - bb.min.y;
  const dz = bb.max.z - bb.min.z;

  const axis: 'x' | 'y' | 'z' =
    dy >= dx && dy >= dz ? 'y' : dx >= dz ? 'x' : 'z';
  const minA = bb.min[axis];
  const span = Math.max(1e-4, bb.max[axis] - minA);
  const isLimbOrElongated = span > 0.06;

  const colors = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  const c = new THREE.Color();
  const phase = (meshName.length * 1.7) % (Math.PI * 2);

  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    const u = (v[axis] - minA) / span;

    let tendonMix = 0;
    if (isLimbOrElongated) {
      if (u < 0.17) {
        tendonMix = 1 - THREE.MathUtils.smoothstep(u, 0.0, 0.17);
      } else if (u > 0.83) {
        tendonMix = THREE.MathUtils.smoothstep(u, 0.83, 1.0);
      }
      tendonMix *= 0.72;
    }

    const fiber = 0.94 + 0.08 * Math.sin(v.x * 160 + v.z * 160 + phase);
    c.copy(bellyColor).multiplyScalar(fiber);
    if (tendonMix > 0) {
      c.lerp(TENDON_COLOR, tendonMix);
    }

    const idx = i * 3;
    colors[idx] = c.r;
    colors[idx + 1] = c.g;
    colors[idx + 2] = c.b;
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.userData.muscleEnhanced = true;
}
