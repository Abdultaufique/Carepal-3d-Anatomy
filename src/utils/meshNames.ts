import * as THREE from 'three';

/**
 * Canonical key: identical for 'Kidney.r', 'Kidneyr' (Three.js sanitized),
 * 'Left ventricle', and 'Left_ventricle'.
 */
export const canon = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Restore original Z-Anatomy names after GLTFLoader's PropertyBinding.sanitizeNodeName()
 * stripped dots/brackets and replaced spaces with underscores.
 * Call immediately on every loaded/cloned GLTF scene.
 */
export function restoreNames(root: THREE.Object3D): void {
  root.traverse((o) => {
    const raw = (o.userData as { name?: unknown })?.name;
    if (typeof raw === 'string' && raw.length > 0) {
      o.name = raw;
    }
  });
}

/** Build a canonicalized Set from raw mesh names. */
export function buildCanonSet(names: Iterable<string>): Set<string> {
  const out = new Set<string>();
  for (const n of names) out.add(canon(n));
  return out;
}

/** Check if a raw/sanitized mesh name exists in a canonicalized Set. */
export function hasMesh(canonSet: Set<string>, name: string): boolean {
  return canonSet.has(canon(name));
}

/** Lookup in a Record keyed by canonical or raw names. */
export function getByCanon<T>(record: Record<string, T> | undefined, name: string): T | undefined {
  if (!record) return undefined;
  if (name in record) return record[name];
  const key = canon(name);
  if (key in record) return record[key];
  for (const [k, v] of Object.entries(record)) {
    if (canon(k) === key) return v;
  }
  return undefined;
}

/**
 * Re-centre each mesh's geometry pivot to its own bounding-box centre so
 * `mesh.scale` scales around the organ/mesh itself rather than world (0,0,0).
 * Do NOT call on `arm_right` or `mouth_throat` (which rely on PIVOT_* / TMJ geometry).
 */
export function recenterPivots(root: THREE.Object3D): void {
  root.updateWorldMatrix(true, true);
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.geometry || m.userData.pivotFixed) return;
    const g = m.geometry.clone();
    g.computeBoundingBox();
    if (!g.boundingBox || g.boundingBox.isEmpty()) return;
    const c = g.boundingBox.getCenter(new THREE.Vector3());
    g.translate(-c.x, -c.y, -c.z);
    m.geometry = g;
    m.position.copy(c);
    m.userData.pivotFixed = true;
    m.userData.basePos = c.clone();
    m.userData.baseRot = m.rotation.clone();
    m.userData.baseScale = m.scale.clone();
  });
  root.updateWorldMatrix(true, true);
}

/**
 * Guarantee every mesh in `root` has immutable baseline transforms (`basePos`, `baseRot`, `baseScale`)
 * stored in `userData` before animation starts, without overwriting existing baselines.
 */
export function ensureBaselineTransforms(root: THREE.Object3D): void {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    if (!m.userData.basePos) m.userData.basePos = m.position.clone();
    if (!m.userData.baseRot) m.userData.baseRot = m.rotation.clone();
    if (!m.userData.baseScale) m.userData.baseScale = m.scale.clone();
  });
}

/** Restore exact baseline transforms on every mesh in `root`. */
export function restoreBaselineTransforms(root: THREE.Object3D): void {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    if (m.userData.basePos instanceof THREE.Vector3) m.position.copy(m.userData.basePos);
    if (m.userData.baseRot instanceof THREE.Euler) m.rotation.copy(m.userData.baseRot);
    if (m.userData.baseScale instanceof THREE.Vector3) m.scale.copy(m.userData.baseScale);
  });
}

/**
 * Compute union bounding-box centre of a set of meshes (e.g. heart chambers)
 * so all chambers pulse together about ONE shared pivot without separating.
 */
export function computeUnionPivot(root: THREE.Object3D, meshNames: Set<string>): THREE.Vector3 | null {
  root.updateWorldMatrix(true, true);
  const box = new THREE.Box3();
  let found = false;
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !hasMesh(meshNames, m.name)) return;
    const b = new THREE.Box3().setFromObject(m);
    if (!b.isEmpty()) {
      box.union(b);
      found = true;
    }
  });
  return found ? box.getCenter(new THREE.Vector3()) : null;
}

