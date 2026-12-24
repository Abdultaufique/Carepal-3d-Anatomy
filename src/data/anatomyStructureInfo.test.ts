import { describe, expect, it } from 'vitest';
import { getBoneStructureInfo, normalizeStructureName } from './anatomyStructureInfo';

describe('anatomyStructureInfo', () => {
  it('normalizes mesh names while preserving anatomical laterality', () => {
    expect(normalizeStructureName('Eleventh rib.l')).toBe('Eleventh rib — Left');
    expect(normalizeStructureName('lung_r')).toBe('Right Lung');
    expect(normalizeStructureName('lung_l')).toBe('Left Lung');
    expect(normalizeStructureName('bronchi')).toBe('Bronchi');
    expect(normalizeStructureName('larynx')).toBe('Larynx');
  });

  it('returns accurate rib-level metadata for Eleventh rib.l (floating rib, T11)', () => {
    const info = getBoneStructureInfo('Eleventh rib.l');
    expect(info).not.toBeNull();
    expect(info?.side).toBe('Left');
    expect(info?.classification).toContain('floating rib');
    expect(info?.articulations.join(' ')).toContain('T11');
    expect(info?.articulations.join(' ')).toContain('No anterior costal cartilage attachment');
  });

  it('returns distinct metadata for Sternum and Femur.r, and null for unknown structures', () => {
    const sternum = getBoneStructureInfo('Sternum');
    expect(sternum?.region).toContain('Thoracic cage');
    expect(sternum?.side).toBe('Midline');

    const femur = getBoneStructureInfo('Femur.r');
    expect(femur?.side).toBe('Right');
    expect(femur?.region).toBe('Lower limb');

    expect(getBoneStructureInfo('Nonexistent imaginary bone')).toBeNull();
  });
});
