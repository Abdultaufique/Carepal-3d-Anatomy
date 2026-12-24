import { describe, expect, it } from 'vitest';
import systemsJson from '../../public/models/systems.json';
import { CASE_VISUAL_META, SPECIAL_CASES } from '../data/cases';
import { TREATMENT_SCRIPTS } from '../data/treatments';
import { ORGANS_META } from './anatomyAnchors';
import { resolveCaseSession, validateAllCases } from './caseInitializer';

const ALL_SYSTEM_MESHES = new Set(Object.values(systemsJson).flat());

describe('caseInitializer & all clinical cases validation', () => {
  it('validates all registered clinical cases without missing metadata or stages', () => {
    const res = validateAllCases();
    expect(res.errors).toEqual([]);
    expect(res.valid).toBe(true);
    expect(SPECIAL_CASES.length).toBeGreaterThanOrEqual(15);
  });

  it('resolves every case cleanly at 0%, 50%, 100%, and invalid scrub progress', () => {
    for (const c of SPECIAL_CASES) {
      for (const p of [0, 0.5, 1, Number.NaN, -0.5, 1.5]) {
        const session = resolveCaseSession(c.id, p);
        expect(session.caseData.id).toBe(c.id);
        expect(session.currentStage).toBeDefined();
        expect(session.currentStage.title.length).toBeGreaterThan(0);
        expect(session.safeProgress).toBeGreaterThanOrEqual(0);
        expect(session.safeProgress).toBeLessThanOrEqual(1);
        expect(Object.keys(session.meshOverrides).length).toBeGreaterThan(0);
        expect(ORGANS_META[session.visualMeta.organPack]).toBeDefined();
      }
    }
  });

  it('verifies every CASE_VISUAL_META targetMesh exists in systems.json', () => {
    for (const c of SPECIAL_CASES) {
      const meta = CASE_VISUAL_META[c.id];
      expect(meta).toBeDefined();
      for (const meshName of meta.targetMeshes) {
        expect(ALL_SYSTEM_MESHES.has(meshName)).toBe(true);
      }
    }
  });

  it('verifies all 25 treatment scripts have valid shots and pathway labels', () => {
    expect(TREATMENT_SCRIPTS.length).toBe(25);
    for (const t of TREATMENT_SCRIPTS) {
      expect(t.id.length).toBeGreaterThan(0);
      expect(t.shots.length).toBeGreaterThanOrEqual(1);
      expect(t.pathwayLabels.length).toBeGreaterThanOrEqual(1);
    }
  });
});
