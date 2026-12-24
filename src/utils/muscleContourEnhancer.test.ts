import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { enhanceMuscleTendonColors } from './muscleContourEnhancer';

describe('muscleContourEnhancer', () => {
  it('adds tendon-to-belly vertex colors with paler attachment ends and richer central belly', () => {
    const geo = new THREE.BufferGeometry();
    // Elongated arm muscle along Y from 1.00 (elbow tendon) -> 1.15 (belly) -> 1.30 (shoulder tendon)
    const positions = new Float32Array([
      0.2, 1.00, 0.0,
      0.2, 1.15, 0.0,
      0.2, 1.30, 0.0,
    ]);
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const bellyColor = new THREE.Color('#9b2c2c');
    enhanceMuscleTendonColors(geo, 'Biceps brachii.r', bellyColor);

    const colorAttr = geo.attributes.color as THREE.BufferAttribute;
    expect(colorAttr).toBeDefined();
    expect(colorAttr.count).toBe(3);

    // Ends (index 0 & 2) should be substantially brighter/paler in G (tendon blend) than central belly (index 1)
    expect(colorAttr.getY(0)).toBeGreaterThan(colorAttr.getY(1) * 2);
    expect(colorAttr.getY(2)).toBeGreaterThan(colorAttr.getY(1) * 2);
  });
});
