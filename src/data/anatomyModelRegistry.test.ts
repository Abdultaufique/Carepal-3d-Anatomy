import { describe, expect, it } from 'vitest';
import { ANATOMY_MODEL_REGISTRY, getAnatomyModelSpec } from './anatomyModelRegistry';

describe('anatomyModelRegistry', () => {
  it('marks male-adult as fully available with Z-Anatomy GLB URLs', () => {
    const male = getAnatomyModelSpec('male');
    expect(male.id).toBe('male-adult');
    expect(male.completeness).toBe('available');
    expect(male.systems.skin.url).toBe('/models/skin.glb');
    expect(male.systems.repro_male.url).toBe('/models/repro_male.glb');
    expect(male.missingRequiredSystems).toHaveLength(0);
  });

  it('marks female-adult as available with Open Anatomy 3D GLB across all 6 systems', () => {
    const female = getAnatomyModelSpec('female');
    expect(female.id).toBe('female-adult');
    expect(female.completeness).toBe('available');
    expect(female.systems.skin.url).toBe('/models/female/anatomy-female.glb');
    expect(female.systems.skeleton.url).toBe('/models/female/bonehub-skeleton.glb');
    expect(female.systems.muscles.url).toBe('/models/female/anatomy-female.glb');
    expect(female.systems.organs.url).toBe('/models/female/anatomy-female.glb');
    expect(female.systems.vessels.url).toBe('/models/female/anatomy-female.glb');
    expect(female.systems.nervous.url).toBe('/models/female/anatomy-female.glb');
    expect(female.systems.repro_female.url).toBe('/models/female/anatomy-female.glb');
    expect(ANATOMY_MODEL_REGISTRY['female-adult'].systems.repro_male.url).toBeNull();
  });
});
