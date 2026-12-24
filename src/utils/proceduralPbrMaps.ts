import * as THREE from 'three';

export interface PbrMicroMaps {
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
}

const CACHE: Partial<Record<'skin' | 'muscle' | 'bone' | 'organ', PbrMicroMaps>> = {};

function hash2d(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function makeTileableMaps(
  kind: 'skin' | 'muscle' | 'bone' | 'organ',
  size = 128
): PbrMicroMaps {
  const height = new Float32Array(size * size);
  const seed = kind === 'skin' ? 11 : kind === 'muscle' ? 23 : kind === 'bone' ? 37 : 53;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let h = hash2d(x, y, seed) * 0.45 + hash2d(x >> 1, y >> 1, seed + 7) * 0.35;
      if (kind === 'muscle') {
        // Longitudinal muscle fiber striation along Y
        const fiberWave = 0.5 + 0.5 * Math.sin((x / size) * Math.PI * 36 + hash2d(x, y >> 2, seed) * 0.8);
        h = h * 0.35 + fiberWave * 0.65;
      } else if (kind === 'skin') {
        // Fine skin pore cellular relief
        const pore = Math.sin((x / size) * Math.PI * 24) * Math.cos((y / size) * Math.PI * 24);
        h = h * 0.6 + (0.5 + 0.25 * pore) * 0.4;
      } else if (kind === 'bone') {
        // Cortical bone longitudinal grain
        const grain = 0.5 + 0.5 * Math.sin((x / size) * Math.PI * 16 + (y / size) * Math.PI * 4);
        h = h * 0.65 + grain * 0.35;
      }
      height[y * size + x] = h;
    }
  }

  const normData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const strength = kind === 'muscle' ? 2.2 : kind === 'bone' ? 1.5 : kind === 'skin' ? 1.1 : 1.0;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (height[y * size + xp] - height[y * size + xm]) * strength;
      const dy = (height[yp * size + x] - height[ym * size + x]) * strength;
      const invLen = 1 / Math.hypot(dx, dy, 1);
      const nx = -dx * invLen;
      const ny = -dy * invLen;
      const nz = invLen;

      const idx = (y * size + x) * 4;
      normData[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      normData[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normData[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normData[idx + 3] = 255;

      const rVal = Math.round(
        THREE.MathUtils.clamp(0.72 + (height[y * size + x] - 0.5) * 0.35, 0.45, 0.98) * 255
      );
      roughData[idx] = rVal;
      roughData[idx + 1] = rVal;
      roughData[idx + 2] = rVal;
      roughData[idx + 3] = 255;
    }
  }

  const normalMap = new THREE.DataTexture(normData, size, size, THREE.RGBAFormat);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(kind === 'muscle' ? 8 : 10, kind === 'muscle' ? 8 : 10);
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(kind === 'muscle' ? 8 : 10, kind === 'muscle' ? 8 : 10);
  roughnessMap.needsUpdate = true;

  return { normalMap, roughnessMap };
}

export function getProceduralPbrMaps(
  kind: 'skin' | 'muscle' | 'bone' | 'organ'
): PbrMicroMaps {
  const existing = CACHE[kind];
  if (existing) return existing;
  const created = makeTileableMaps(kind);
  CACHE[kind] = created;
  return created;
}
