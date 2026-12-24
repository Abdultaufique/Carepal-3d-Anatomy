import * as THREE from 'three';
import { canon } from '../utils/meshNames';
import type { EvaluatedMeshOverride } from '../utils/treatmentEngine';

export interface FocusCameraPose {
  position: [number, number, number];
  target: [number, number, number];
  matchedMeshCount: number;
}

/**
 * Resolves exact Three.js Mesh objects inside the loaded anatomy scene
 * matching the canonical target mesh names, computes their real world bounding box,
 * and returns a framed camera position + target.
 */
export function computeFocusCameraFromScene(
  root: THREE.Object3D,
  targetMeshNames: string[]
): FocusCameraPose | null {
  if (!targetMeshNames || targetMeshNames.length === 0) return null;

  const targetSet = new Set(targetMeshNames.map((n) => canon(n)));
  const box = new THREE.Box3();
  let matchedCount = 0;

  root.updateWorldMatrix(true, true);
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const objName = obj.userData?.name ? String(obj.userData.name) : obj.name;
    if (!objName || !targetSet.has(canon(objName))) return;
    const meshBox = new THREE.Box3().setFromObject(obj);
    if (!meshBox.isEmpty()) {
      box.union(meshBox);
      matchedCount += 1;
    }
  });

  if (matchedCount === 0 || box.isEmpty()) return null;

  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);

  const maxDim = Math.max(size.x, size.y, size.z, 0.08);
  const dist = Math.min(1.6, Math.max(0.28, maxDim * 2.6));

  return {
    target: [center.x, center.y, center.z],
    position: [center.x + dist * 0.35, center.y + dist * 0.14, center.z + dist],
    matchedMeshCount: matchedCount,
  };
}

/**
 * Builds per-mesh overrides for clinical focus:
 * - Target meshes: 100% opacity, bright cyan/sky emissive highlight
 * - Supporting meshes: subtle 22% opacity for anatomical context
 * - Unrelated meshes: faint 8% opacity (handled via defaultUnfocusedOpacity)
 */
export function buildClinicalFocusMeshOverrides(
  targetMeshNames: string[],
  supportingMeshNames: string[] = []
): Record<string, EvaluatedMeshOverride> {
  const map: Record<string, EvaluatedMeshOverride> = {};

  for (const sup of supportingMeshNames) {
    map[sup] = {
      opacity: 0.22,
      emissiveIntensity: 0,
    };
  }

  for (const target of targetMeshNames) {
    map[target] = {
      color: '#38bdf8',
      emissive: '#0ea5e9',
      emissiveIntensity: 0.65,
      opacity: 1,
    };
  }

  return map;
}
