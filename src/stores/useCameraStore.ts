import * as THREE from 'three';
import { create } from 'zustand';
import bodyMeta from '../../public/models/meta.json';

export type CameraPresetId = 'front' | 'back' | 'left' | 'right' | 'top' | 'reset';
export type BodyRegionId = 'full' | 'head' | 'chest' | 'abdomen' | 'pelvis' | 'legs';

export interface BoundsSnapshot {
  center: [number, number, number];
  size: [number, number, number];
}

const META_SIZE: [number, number, number] = [
  bodyMeta.max[0] - bodyMeta.min[0],
  bodyMeta.max[1] - bodyMeta.min[1],
  bodyMeta.max[2] - bodyMeta.min[2],
];

const DEFAULT_BOUNDS: BoundsSnapshot = {
  center: bodyMeta.center as [number, number, number],
  size: META_SIZE,
};

const PRESET_DIRECTIONS: Record<CameraPresetId, [number, number, number]> = {
  front: [0, 0.05, 1],
  back: [0, 0.05, -1],
  left: [-1, 0.05, 0],
  right: [1, 0.05, 0],
  top: [0, 1, 0.08],
  reset: [0.16, 0.07, 1],
};

export function computeFitCameraPosition(
  center: [number, number, number],
  size: [number, number, number],
  direction: [number, number, number],
  fovDeg = 42,
  aspect = 1,
  margin = 1.34
): { position: [number, number, number]; target: [number, number, number]; distance: number } {
  const dir = new THREE.Vector3(...direction).normalize();
  const maxDim = Math.max(size[0], size[1], size[2], 0.5);
  const vFov = THREE.MathUtils.degToRad(fovDeg);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(0.5, aspect));

  const isTop = Math.abs(dir.y) > 0.9;
  const verticalSpan = isTop ? Math.max(size[0], size[2], 0.5) : Math.max(size[1], 0.5);
  const horizontalSpan = Math.max(size[0], size[2], 0.4);

  const distV = (verticalSpan * margin) / (2 * Math.tan(vFov / 2));
  const distH = (horizontalSpan * margin) / (2 * Math.tan(hFov / 2));
  const distance = Math.max(distV, distH, maxDim * 0.9);

  const pos: [number, number, number] = [
    Number((center[0] + dir.x * distance).toFixed(3)),
    Number((center[1] + dir.y * distance).toFixed(3)),
    Number((center[2] + dir.z * distance).toFixed(3)),
  ];

  return { position: pos, target: [...center], distance };
}

interface CameraState {
  preset: CameraPresetId;
  region: BodyRegionId;
  position: [number, number, number];
  target: [number, number, number];
  distance: number;
  bounds: BoundsSnapshot;
  aspect: number;
  fov: number;
  flyNonce: number;
  isInteracting: boolean;

  setViewportMetrics: (fov: number, aspect: number) => void;
  setBoundsAndFit: (bounds: BoundsSnapshot, triggerFly?: boolean) => void;
  setPreset: (preset: CameraPresetId) => void;
  flyToRegion: (region: BodyRegionId) => void;
  flyTo: (position: [number, number, number], target: [number, number, number]) => void;
  resetView: () => void;
  setInteracting: (interacting: boolean) => void;
}

const INITIAL_FIT = computeFitCameraPosition(
  DEFAULT_BOUNDS.center,
  DEFAULT_BOUNDS.size,
  PRESET_DIRECTIONS.reset,
  42,
  1,
  1.34
);

export const useCameraStore = create<CameraState>((set, get) => ({
  preset: 'reset',
  region: 'full',
  position: INITIAL_FIT.position,
  target: INITIAL_FIT.target,
  distance: INITIAL_FIT.distance,
  bounds: DEFAULT_BOUNDS,
  aspect: 1,
  fov: 42,
  flyNonce: 0,
  isInteracting: false,

  setViewportMetrics: (fov, aspect) => set({ fov, aspect }),

  setBoundsAndFit: (bounds, triggerFly = true) => {
    const { preset, fov, aspect, flyNonce } = get();
    const fit = computeFitCameraPosition(
      bounds.center,
      bounds.size,
      PRESET_DIRECTIONS[preset],
      fov,
      aspect,
      1.34
    );
    set({
      bounds,
      position: fit.position,
      target: fit.target,
      distance: fit.distance,
      flyNonce: triggerFly ? flyNonce + 1 : flyNonce,
    });
  },

  setPreset: (preset) => {
    const { bounds, fov, aspect, flyNonce } = get();
    const fit = computeFitCameraPosition(
      bounds.center,
      bounds.size,
      PRESET_DIRECTIONS[preset],
      fov,
      aspect,
      1.34
    );
    set({
      preset,
      region: 'full',
      position: fit.position,
      target: fit.target,
      distance: fit.distance,
      flyNonce: flyNonce + 1,
    });
  },

  flyToRegion: (region) => {
    const { bounds, fov, aspect, flyNonce } = get();
    if (region === 'full') {
      const fit = computeFitCameraPosition(
        bounds.center,
        bounds.size,
        PRESET_DIRECTIONS.reset,
        fov,
        aspect,
        1.18
      );
      set({
        preset: 'reset',
        region: 'full',
        position: fit.position,
        target: fit.target,
        distance: fit.distance,
        flyNonce: flyNonce + 1,
      });
      return;
    }

    const minY = bounds.center[1] - bounds.size[1] / 2;
    const h = bounds.size[1];
    const regionFrac: Record<Exclude<BodyRegionId, 'full'>, { yFrac: number; dist: number }> = {
      head: { yFrac: 0.91, dist: 0.55 },
      chest: { yFrac: 0.74, dist: 0.72 },
      abdomen: { yFrac: 0.59, dist: 0.72 },
      pelvis: { yFrac: 0.48, dist: 0.72 },
      legs: { yFrac: 0.25, dist: 1.0 },
    };
    const cfg = regionFrac[region];
    const target: [number, number, number] = [
      bounds.center[0],
      Number((minY + h * cfg.yFrac).toFixed(3)),
      bounds.center[2],
    ];
    const position: [number, number, number] = [
      Number((target[0] + cfg.dist * 0.22).toFixed(3)),
      Number((target[1] + 0.05).toFixed(3)),
      Number((target[2] + cfg.dist).toFixed(3)),
    ];
    set({
      region,
      position,
      target,
      distance: cfg.dist,
      flyNonce: flyNonce + 1,
    });
  },

  flyTo: (position, target) => {
    const dx = position[0] - target[0];
    const dy = position[1] - target[1];
    const dz = position[2] - target[2];
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
    set((s) => ({
      position,
      target,
      distance,
      flyNonce: s.flyNonce + 1,
    }));
  },

  resetView: () => {
    get().setPreset('reset');
  },

  setInteracting: (isInteracting) => set({ isInteracting }),
}));
