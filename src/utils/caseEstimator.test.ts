import { describe, expect, it } from 'vitest';
import systemsJson from '../../public/models/systems.json';
import { CASE_VISUAL_META, SPECIAL_CASES } from '../data/cases';
import { getKidneyStonePreset, KIDNEY_STONE_PRESETS } from './caseEstimator';
import { canon, hasMesh } from './meshNames';

describe('kidney stone preset comparisons & 15 cases mesh validation', () => {
  it('provides 3 illustrative presets without personalized medical calculation', () => {
    expect(KIDNEY_STONE_PRESETS).toHaveLength(3);
    const hydrated = getKidneyStonePreset('small-hydrated');
    const lowWater = getKidneyStonePreset('small-low-water');

    expect(hydrated.flowSpeedMultiplier).toBeGreaterThan(lowWater.flowSpeedMultiplier);
    expect(hydrated.seeDoctorWarning).toBe(false);
  });

  it('flags seeDoctorWarning on the larger-stone preset', () => {
    const larger = getKidneyStonePreset('larger-stone');
    expect(larger.seeDoctorWarning).toBe(true);
    expect(larger.stoneSizeMm).toBeGreaterThanOrEqual(6);
  });

  it('resolves every targetMesh for all 15 Special Cases against systems.json', () => {
    const allCanon = new Set(Object.values(systemsJson).flat().map((n) => canon(n)));
    expect(SPECIAL_CASES.length).toBe(15);
    const missing: string[] = [];
    for (const c of SPECIAL_CASES) {
      const meta = CASE_VISUAL_META[c.id];
      expect(meta).toBeDefined();
      for (const m of meta.targetMeshes) {
        if (!hasMesh(allCanon, m)) missing.push(`${c.id}:${m}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
