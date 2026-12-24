import { describe, expect, it } from 'vitest';
import { getProceduralPbrMaps } from './proceduralPbrMaps';

describe('proceduralPbrMaps', () => {
  it('generates and caches tileable normalMap and roughnessMap for skin, muscle, bone, and organ', () => {
    for (const kind of ['skin', 'muscle', 'bone', 'organ'] as const) {
      const maps = getProceduralPbrMaps(kind);
      expect(maps.normalMap.image.width).toBe(128);
      expect(maps.roughnessMap.image.width).toBe(128);
      expect(getProceduralPbrMaps(kind)).toBe(maps);
    }
  });
});
