import { useMemo } from 'react';
import * as THREE from 'three';
import { create } from 'zustand';
import organsMeta from '../../public/models/organs/organs_meta.json';
import rigMeta from '../../public/models/rig_meta.json';
import type { AnchorRef } from '../types/treatment';
import { canon } from './meshNames';

export interface MeshAnchor {
  name: string;
  centroid: [number, number, number];
  top: [number, number, number];
  bottom: [number, number, number];
  size: [number, number, number];
  /** Smooth sampled centerline for tubular meshes (ordered top-to-bottom along main axis) */
  centerline: [number, number, number][];
}

export interface OrganMetaEntry {
  file: string;
  parts: string[];
  world_center_yup: [number, number, number];
  size_yup: [number, number, number];
}

export const ORGANS_META = organsMeta as unknown as Record<string, OrganMetaEntry>;

/**
 * Sample a smooth centerline polyline along the dominant axis of a BufferGeometry.
 * Bins vertices into `bins` slices along the longest bounding-box axis and averages each slice.
 */
export function sampleMeshCenterline(
  geometry: THREE.BufferGeometry,
  worldMatrix: THREE.Matrix4,
  bins = 8,
  descendingY = true
): [number, number, number][] {
  const posAttr = geometry.attributes.position;
  if (!posAttr || posAttr.count === 0) return [];

  const v = new THREE.Vector3();
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;

  const step = Math.max(1, Math.floor(posAttr.count / 1200));
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < posAttr.count; i += step) {
    v.fromBufferAttribute(posAttr, i).applyMatrix4(worldMatrix);
    points.push(v.clone());
    if (v.x < minX) minX = v.x;
    if (v.x > maxX) maxX = v.x;
    if (v.y < minY) minY = v.y;
    if (v.y > maxY) maxY = v.y;
    if (v.z < minZ) minZ = v.z;
    if (v.z > maxZ) maxZ = v.z;
  }

  const dx = maxX - minX;
  const dy = maxY - minY;
  const dz = maxZ - minZ;
  const axis: 'x' | 'y' | 'z' =
    dy >= dx && dy >= dz ? 'y' : dx >= dz ? 'x' : 'z';
  const minVal = axis === 'x' ? minX : axis === 'y' ? minY : minZ;
  const span = Math.max(1e-4, axis === 'x' ? dx : axis === 'y' ? dy : dz);

  const buckets: { sum: THREE.Vector3; count: number }[] = Array.from(
    { length: bins },
    () => ({ sum: new THREE.Vector3(), count: 0 })
  );

  for (const p of points) {
    const val = axis === 'x' ? p.x : axis === 'y' ? p.y : p.z;
    const idx = Math.min(bins - 1, Math.max(0, Math.floor(((val - minVal) / span) * bins)));
    buckets[idx].sum.add(p);
    buckets[idx].count += 1;
  }

  const line: [number, number, number][] = buckets
    .filter((b) => b.count > 0)
    .map((b) => {
      const avg = b.sum.divideScalar(b.count);
      return [
        Number(avg.x.toFixed(4)),
        Number(avg.y.toFixed(4)),
        Number(avg.z.toFixed(4)),
      ] as [number, number, number];
    });

  if (axis === 'y' && descendingY) {
    line.reverse();
  }
  return line;
}

/**
 * Compute world-space bounding box anchor + optional centerline for a THREE.Mesh.
 */
export function computeMeshAnchor(mesh: THREE.Mesh, bins = 8): MeshAnchor {
  mesh.updateWorldMatrix(true, false);
  const box = new THREE.Box3().setFromObject(mesh);
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);

  const centerline: [number, number, number][] =
    mesh.geometry && mesh.geometry.attributes.position
      ? sampleMeshCenterline(mesh.geometry, mesh.matrixWorld, bins, true)
      : ([
          [center.x, box.max.y, center.z],
          [center.x, center.y, center.z],
          [center.x, box.min.y, center.z],
        ] as [number, number, number][]);

  return {
    name: mesh.name,
    centroid: [
      Number(center.x.toFixed(4)),
      Number(center.y.toFixed(4)),
      Number(center.z.toFixed(4)),
    ],
    top: [
      Number(center.x.toFixed(4)),
      Number(box.max.y.toFixed(4)),
      Number(center.z.toFixed(4)),
    ],
    bottom: [
      Number(center.x.toFixed(4)),
      Number(box.min.y.toFixed(4)),
      Number(center.z.toFixed(4)),
    ],
    size: [
      Number(size.x.toFixed(4)),
      Number(size.y.toFixed(4)),
      Number(size.z.toFixed(4)),
    ],
    centerline,
  };
}

/**
 * Extract anchors for all meshes inside a loaded GLTF scene root.
 */
export function extractSceneAnchors(root: THREE.Object3D, bins = 8): Record<string, MeshAnchor> {
  const result: Record<string, MeshAnchor> = {};
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && obj.name) {
      const anchor = computeMeshAnchor(obj as THREE.Mesh, bins);
      result[obj.name] = anchor;
      result[canon(obj.name)] = anchor;
    }
  });
  return result;
}

/** Canonical-safe anchor lookup. */
export function getAnchor(anchors: Record<string, MeshAnchor>, name: string): MeshAnchor | undefined {
  return anchors[name] ?? anchors[canon(name)];
}

const warnedMissing = new Set<string>();
function warnMissingAnchor(meshName: string, systemLoaded: boolean): void {
  if (!systemLoaded || warnedMissing.has(meshName)) return;
  warnedMissing.add(meshName);
  console.error(`[CarePal Anchors] Mesh "${meshName}" not found after system GLB loaded.`);
  useAnatomyAnchorStore.getState().recordUnresolved(meshName);
}

/** Fallback camera focus derived directly from organs_meta.json (never hand-typed). */
export function getOrganMetaCenter(organId: keyof typeof ORGANS_META): [number, number, number] {
  const entry = ORGANS_META[organId];
  return entry ? [...entry.world_center_yup] : [0, 0.9, 0];
}

/**
 * Build a monotonic kidney-stone urinary path from real loaded mesh anchors:
 * Kidney.r (renal pelvis) -> Ureter.r centerline -> Urinary bladder -> Urethra -> Exit
 * Falls back cleanly to organs_meta.json world_center_yup positions before GLBs finish loading.
 */
export function buildUrinaryStonePath(
  anchors: Record<string, MeshAnchor>,
  urethraVariant: 'male' | 'female' = 'male'
): THREE.Vector3[] {
  const organsLoaded = useAnatomyAnchorStore.getState().loadedSystems.includes('organs');
  const kidneyCenter = ORGANS_META.kidneys?.world_center_yup ?? [0, 1.03, 0];
  const bladderCenter = ORGANS_META.bladder?.world_center_yup ?? [0, 0.93, 0.02];

  const pelvisAnchor = getAnchor(anchors, 'Renal pelvis.r') ?? getAnchor(anchors, 'Kidney.r');
  if (!pelvisAnchor) warnMissingAnchor('Renal pelvis.r', organsLoaded);
  const pelvisR = pelvisAnchor?.centroid ?? [
    kidneyCenter[0] - 0.048,
    kidneyCenter[1] + 0.075,
    kidneyCenter[2] - 0.025,
  ];

  const ureterAnchor = getAnchor(anchors, 'Ureter.r');
  if (!ureterAnchor) warnMissingAnchor('Ureter.r', organsLoaded);
  const ureterLine = ureterAnchor?.centerline;
  const ureterPts: THREE.Vector3[] =
    ureterLine && ureterLine.length >= 3
      ? ureterLine.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
      : [
          new THREE.Vector3(pelvisR[0] + 0.01, pelvisR[1] - 0.02, pelvisR[2] + 0.008),
          new THREE.Vector3(pelvisR[0] + 0.02, (pelvisR[1] + bladderCenter[1]) / 2, (pelvisR[2] + bladderCenter[2]) / 2),
          new THREE.Vector3(bladderCenter[0] - 0.018, bladderCenter[1] + 0.02, bladderCenter[2] + 0.01),
        ];

  const bladderAnchor = getAnchor(anchors, 'Urinary bladder');
  if (!bladderAnchor) warnMissingAnchor('Urinary bladder', organsLoaded);
  const bladderPt = bladderAnchor?.centroid
    ? new THREE.Vector3(...bladderAnchor.centroid)
    : new THREE.Vector3(bladderCenter[0], bladderCenter[1] - 0.03, bladderCenter[2] + 0.02);

  const urethraAnchor = getAnchor(anchors, 'Urethra');
  if (!urethraAnchor) warnMissingAnchor('Urethra', organsLoaded);
  const urethraStart = urethraAnchor?.top
    ? new THREE.Vector3(...urethraAnchor.top)
    : new THREE.Vector3(bladderPt.x, bladderPt.y - 0.035, bladderPt.z + 0.015);
  const urethraEnd = urethraAnchor?.bottom
    ? new THREE.Vector3(...urethraAnchor.bottom)
    : new THREE.Vector3(
        bladderPt.x,
        bladderPt.y - (urethraVariant === 'male' ? 0.14 : 0.095),
        bladderPt.z + (urethraVariant === 'male' ? 0.055 : 0.025)
      );

  const exitPt = new THREE.Vector3(
    urethraEnd.x,
    urethraEnd.y - 0.06,
    urethraEnd.z + (urethraVariant === 'male' ? 0.02 : 0.008)
  );

  // Deduplicate adjacent identical/too-close points and ensure strictly descending Y
  const raw = [
    new THREE.Vector3(...pelvisR),
    ...ureterPts,
    bladderPt,
    urethraStart,
    urethraEnd,
    exitPt,
  ];
  const filtered: THREE.Vector3[] = [];
  for (const pt of raw) {
    const prev = filtered[filtered.length - 1];
    if (!prev || prev.distanceTo(pt) > 0.008) {
      if (prev && pt.y > prev.y) {
        pt.y = prev.y - 0.004;
      }
      filtered.push(pt);
    }
  }
  return filtered;
}

/**
 * Resolve a symbolic AnchorRef to a world-space 3D point from loaded Z-Anatomy meshes
 * (with organs_meta.json fallbacks before GLBs finish loading).
 */
export function resolveAnchorRef(
  anchors: Record<string, MeshAnchor>,
  ref: AnchorRef
): THREE.Vector3 {
  const loaded = useAnatomyAnchorStore.getState().loadedSystems;
  const fromMesh = (name: string, sys = 'organs') => {
    const a = getAnchor(anchors, name);
    if (a?.centroid) return new THREE.Vector3(...a.centroid);
    warnMissingAnchor(name, loaded.includes(sys));
    return null;
  };
  const mouthCenter = rigMeta.mouth_center_yup as [number, number, number];

  switch (ref) {
    case 'mouth':
      return fromMesh('Tongue', 'mouth_throat') ?? new THREE.Vector3(...mouthCenter);
    case 'pharynx':
      return fromMesh('Oropharynx', 'mouth_throat') ?? new THREE.Vector3(mouthCenter[0], mouthCenter[1] - 0.01, mouthCenter[2] - 0.025);
    case 'esophagus':
      return fromMesh('Oesophagus') ?? new THREE.Vector3(...ORGANS_META.stomach.world_center_yup);
    case 'stomach':
      return fromMesh('Stomach') ?? new THREE.Vector3(...ORGANS_META.stomach.world_center_yup);
    case 'smallIntestine':
      return fromMesh('Jejunum') ?? new THREE.Vector3(...ORGANS_META.intestine.world_center_yup);
    case 'colon':
      return fromMesh('Transverse colon') ?? new THREE.Vector3(...ORGANS_META.intestine.world_center_yup);
    case 'liver':
      return fromMesh('Liver') ?? new THREE.Vector3(...ORGANS_META.liver.world_center_yup);
    case 'pancreas':
      return fromMesh('Pancreas') ?? new THREE.Vector3(...ORGANS_META.pancreas.world_center_yup);
    case 'heart':
      return fromMesh('Left ventricle') ?? new THREE.Vector3(...ORGANS_META.heart.world_center_yup);
    case 'lungs':
      return (
        fromMesh('Superior lobe of right lung') ??
        new THREE.Vector3(...ORGANS_META.lungs.world_center_yup)
      );
    case 'trachea':
      return fromMesh('Trachea') ?? new THREE.Vector3(...ORGANS_META.lungs.world_center_yup);
    case 'brain':
      return (
        fromMesh('Cingulate gyrus (Posteroventral part*).l') ??
        new THREE.Vector3(...ORGANS_META.brain.world_center_yup)
      );
    case 'kidney_r':
      return fromMesh('Kidney.r') ?? new THREE.Vector3(...ORGANS_META.kidneys.world_center_yup);
    case 'kidney_l':
      return fromMesh('Kidney.l') ?? new THREE.Vector3(...ORGANS_META.kidneys.world_center_yup);
    case 'ureter_r':
      return fromMesh('Ureter.r') ?? new THREE.Vector3(...ORGANS_META.kidneys.world_center_yup);
    case 'bladder':
      return fromMesh('Urinary bladder') ?? new THREE.Vector3(...ORGANS_META.bladder.world_center_yup);
    case 'urethra':
      return fromMesh('Urethra') ?? new THREE.Vector3(...ORGANS_META.bladder.world_center_yup);
    case 'eye_l':
      return new THREE.Vector3(...ORGANS_META.eye.world_center_yup);
    case 'ear_r':
      return fromMesh('Cochlea.r', 'ear') ?? new THREE.Vector3(...ORGANS_META.brain.world_center_yup);
    case 'thyroid':
      return fromMesh('Thyroid gland') ?? new THREE.Vector3(...ORGANS_META.thyroid.world_center_yup);
    case 'aorta':
      return fromMesh('Ascending aorta', 'vessels') ?? new THREE.Vector3(...ORGANS_META.heart.world_center_yup);
    case 'deltoid_r':
      return new THREE.Vector3(...(rigMeta.pivots_yup.shoulder as [number, number, number]));
    case 'knee_r':
      return fromMesh('Patella.r', 'skeleton') ?? new THREE.Vector3(-0.095, 0.48, 0.025);
    case 'full_body':
    default:
      return new THREE.Vector3(0, 0.854, 0.004);
  }
}

/**
 * Build a smooth 3D polyline from a sequence of AnchorRefs, using centerline
 * points whenever a tubular mesh (esophagus, ureter, smallIntestine, aorta) is traversed.
 */
export function buildAnchorPath(
  anchors: Record<string, MeshAnchor>,
  refs: AnchorRef[]
): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  for (const ref of refs) {
    const oesoph = ref === 'esophagus' ? getAnchor(anchors, 'Oesophagus') : undefined;
    if (oesoph?.centerline && oesoph.centerline.length >= 2) {
      pts.push(
        new THREE.Vector3(...oesoph.centerline[0]),
        new THREE.Vector3(...oesoph.centerline[Math.floor(oesoph.centerline.length / 2)]),
        new THREE.Vector3(...oesoph.centerline[oesoph.centerline.length - 1])
      );
      continue;
    }
    const ureter = ref === 'ureter_r' ? getAnchor(anchors, 'Ureter.r') : undefined;
    if (ureter?.centerline && ureter.centerline.length >= 2) {
      for (const p of ureter.centerline) {
        pts.push(new THREE.Vector3(...p));
      }
      continue;
    }
    const jejunum = ref === 'smallIntestine' ? getAnchor(anchors, 'Jejunum') : undefined;
    if (jejunum?.centerline && jejunum.centerline.length >= 2) {
      pts.push(
        new THREE.Vector3(...jejunum.centerline[0]),
        new THREE.Vector3(...jejunum.centerline[jejunum.centerline.length - 1])
      );
      continue;
    }
    const aorta = ref === 'aorta' ? getAnchor(anchors, 'Ascending aorta') : undefined;
    if (aorta?.centerline && aorta.centerline.length >= 2) {
      pts.push(
        new THREE.Vector3(...aorta.centerline[0]),
        new THREE.Vector3(...aorta.centerline[aorta.centerline.length - 1])
      );
      continue;
    }
    pts.push(resolveAnchorRef(anchors, ref));
  }
  return pts.length >= 2
    ? pts
    : [
        new THREE.Vector3(...(rigMeta.mouth_center_yup as [number, number, number])),
        new THREE.Vector3(...ORGANS_META.stomach.world_center_yup),
      ];
}

/**
 * Build a symbolic medicine journey path from real mesh anchors.
 */
export function buildMedicineJourneyPath(
  anchors: Record<string, MeshAnchor>,
  stages: string[]
): THREE.Vector3[] {
  const heartC = anchors['Left ventricle']?.centroid ?? ORGANS_META.heart.world_center_yup;
  const lungC = anchors['Superior lobe of right lung']?.centroid ?? ORGANS_META.lungs.world_center_yup;
  const stomachC = anchors['Stomach']?.centroid ?? ORGANS_META.stomach.world_center_yup;
  const oesophLine = anchors['Oesophagus']?.centerline;
  const jejunumLine = anchors['Jejunum']?.centerline;
  const brainC = ORGANS_META.brain.world_center_yup;
  const kidneyC = anchors['Kidney.r']?.centroid ?? ORGANS_META.kidneys.world_center_yup;
  const liverC = anchors['Liver']?.centroid ?? ORGANS_META.liver.world_center_yup;
  const pancreasC = anchors['Pancreas']?.centroid ?? ORGANS_META.pancreas.world_center_yup;
  const tracheaC = anchors['Trachea']?.centroid ?? [0, 1.43, 0.02];

  const pts: THREE.Vector3[] = [];
  for (const stage of stages) {
    if (stage === 'mouth') {
      pts.push(new THREE.Vector3(0, 1.54, 0.095));
    } else if (stage === 'pharynx') {
      pts.push(new THREE.Vector3(0, 1.51, 0.03));
    } else if (stage === 'esophagus') {
      if (oesophLine && oesophLine.length >= 2) {
        pts.push(
          new THREE.Vector3(...oesophLine[0]),
          new THREE.Vector3(...oesophLine[Math.floor(oesophLine.length / 2)]),
          new THREE.Vector3(...oesophLine[oesophLine.length - 1])
        );
      } else {
        pts.push(new THREE.Vector3(0.0, 1.42, 0.01), new THREE.Vector3(0.015, 1.28, 0.005));
      }
    } else if (stage === 'stomach') {
      pts.push(new THREE.Vector3(...stomachC));
    } else if (stage === 'smallIntestine') {
      if (jejunumLine && jejunumLine.length >= 2) {
        pts.push(
          new THREE.Vector3(...jejunumLine[0]),
          new THREE.Vector3(...jejunumLine[jejunumLine.length - 1])
        );
      } else {
        pts.push(new THREE.Vector3(...(ORGANS_META.intestine.world_center_yup)));
      }
    } else if (stage === 'trachea') {
      pts.push(new THREE.Vector3(...tracheaC));
    } else if (stage === 'bloodstream') {
      pts.push(new THREE.Vector3(...heartC));
    } else if (stage === 'target:brain') {
      pts.push(new THREE.Vector3(...brainC));
    } else if (stage === 'target:lungs') {
      pts.push(new THREE.Vector3(...lungC));
    } else if (stage === 'target:heart') {
      pts.push(new THREE.Vector3(...heartC));
    } else if (stage === 'target:kidney' || stage === 'target:kidneys') {
      pts.push(new THREE.Vector3(...kidneyC));
    } else if (stage === 'target:liver') {
      pts.push(new THREE.Vector3(...liverC));
    } else if (stage === 'target:pancreas') {
      pts.push(new THREE.Vector3(...pancreasC));
    } else if (stage === 'target:stomach') {
      pts.push(new THREE.Vector3(...stomachC));
    } else if (stage === 'target:shoulder' || stage === 'target:muscle') {
      pts.push(new THREE.Vector3(-0.19, 1.38, 0.02));
    }
  }

  if (pts.length < 2) {
    return [new THREE.Vector3(0, 1.54, 0.095), new THREE.Vector3(...stomachC)];
  }
  return pts;
}

interface AnchorStoreState {
  anchors: Record<string, MeshAnchor>;
  loadedSystems: string[];
  unresolvedNames: string[];
  registerAnchors: (next: Record<string, MeshAnchor>, systemId?: string) => void;
  recordUnresolved: (name: string) => void;
}

export const useAnatomyAnchorStore = create<AnchorStoreState>((set) => ({
  anchors: {},
  loadedSystems: [],
  unresolvedNames: [],
  registerAnchors: (next, systemId) =>
    set((s) => ({
      anchors: { ...s.anchors, ...next },
      loadedSystems:
        systemId && !s.loadedSystems.includes(systemId)
          ? [...s.loadedSystems, systemId]
          : s.loadedSystems,
    })),
  recordUnresolved: (name) =>
    set((s) => ({
      unresolvedNames: s.unresolvedNames.includes(name)
        ? s.unresolvedNames
        : [...s.unresolvedNames, name],
    })),
}));

/**
 * React hook returning live world-space mesh anchors + helper builders.
 */
export function useAnatomyAnchors() {
  const anchors = useAnatomyAnchorStore((s) => s.anchors);
  return useMemo(
    () => ({
      anchors,
      getAnchor: (meshName: string) => getAnchor(anchors, meshName) ?? null,
      getUrinaryPath: (variant: 'male' | 'female' = 'male') =>
        buildUrinaryStonePath(anchors, variant),
      getMedicinePath: (stages: string[]) => buildMedicineJourneyPath(anchors, stages),
      resolveRef: (ref: AnchorRef) => resolveAnchorRef(anchors, ref),
      getAnchorPath: (refs: AnchorRef[]) => buildAnchorPath(anchors, refs),
    }),
    [anchors]
  );
}
