import { describe, expect, it } from 'vitest';
import systemsJson from '../../../public/models/systems.json';
import { evaluateTreatmentAtProgress } from '../../utils/treatmentEngine';
import { TREATMENT_SCRIPTS } from './index';

describe('Treatment Script Engine & 25 scripts', () => {
  const allKnownMeshes = new Set(Object.values(systemsJson).flat());

  it('provides at least 20 data-driven treatment scripts (including kidney-stone flagship)', () => {
    expect(TREATMENT_SCRIPTS.length).toBeGreaterThanOrEqual(20);
    expect(TREATMENT_SCRIPTS.some((t) => t.id === 'kidney-stone' && t.isFlagship)).toBe(true);
  });

  it('validates that every mesh referenced in shots and precautions exists in systems.json', () => {
    const missing: string[] = [];
    for (const script of TREATMENT_SCRIPTS) {
      for (const shot of script.shots) {
        for (const eff of shot.effects ?? []) {
          for (const mesh of eff.meshes) {
            if (!allKnownMeshes.has(mesh)) {
              missing.push(`${script.id}/${shot.id}:${mesh}`);
            }
          }
        }
      }
      for (const p of script.precautions) {
        for (const eff of p.shot.effects ?? []) {
          for (const mesh of eff.meshes) {
            if (!allKnownMeshes.has(mesh)) {
              missing.push(`${script.id}/precaution:${p.id}:${mesh}`);
            }
          }
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('evaluates treatment progress deterministically for scrubbing and before/after', () => {
    const headache = TREATMENT_SCRIPTS.find((t) => t.id === 'headache')!;
    const start = evaluateTreatmentAtProgress(headache, 0);
    const end = evaluateTreatmentAtProgress(headache, 0.98);
    expect(start.shot.id).toBe('take');
    expect(end.shot.id).toBe('calm');
    expect(end.isAfterPhase).toBe(true);
  });
});
