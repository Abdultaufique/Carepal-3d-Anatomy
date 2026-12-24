import { describe, expect, it } from 'vitest';
import systemsJson from '../../public/models/systems.json';
import { canon } from '../utils/meshNames';
import { BMI_IMPACT_DATA, classifyBmiBand } from '../utils/bmiImpact';

describe('bmiImpact data & classification', () => {
  it('classifies WHO standard boundaries accurately (18.4 / 18.5 / 24.9 / 25 / 29.9 / 30)', () => {
    expect(classifyBmiBand(18.4).band?.id).toBe('underweight');
    expect(classifyBmiBand(18.5).band?.id).toBe('normal');
    expect(classifyBmiBand(24.9).band?.id).toBe('normal');
    expect(classifyBmiBand(25.0).band?.id).toBe('overweight');
    expect(classifyBmiBand(29.9).band?.id).toBe('overweight');
    expect(classifyBmiBand(30.0).band?.id).toBe('obese');
  });

  it('switches thresholds when Asian cut-offs are enabled (22.9 / 23.0 / 24.9 / 25.0)', () => {
    expect(classifyBmiBand(22.9, { asianCutoffs: true }).band?.id).toBe('normal');
    expect(classifyBmiBand(23.0, { asianCutoffs: true }).band?.id).toBe('overweight');
    expect(classifyBmiBand(24.9, { asianCutoffs: true }).band?.id).toBe('overweight');
    expect(classifyBmiBand(25.0, { asianCutoffs: true }).band?.id).toBe('obese');
  });

  it('gates adult-only bands for age < 18 or pregnancy', () => {
    const child = classifyBmiBand(22, { ageYears: 15 });
    expect(child.adultOnlyGated).toBe(true);
    expect(child.band).toBeNull();
    expect(child.gateMessage).toContain('adults');

    const preg = classifyBmiBand(28, { ageYears: 28, pregnant: true });
    expect(preg.adultOnlyGated).toBe(true);
    expect(preg.band).toBeNull();
  });

  it('validates all 5 categories and resolves every focus mesh through systems.json or virtual targets', () => {
    expect(BMI_IMPACT_DATA.categories).toHaveLength(5);
    const allCanon = new Set(Object.values(systemsJson).flat().map(canon));
    const virtualTargets = new Set(['skin', 'fatlayer']);

    for (const cat of BMI_IMPACT_DATA.categories) {
      expect(cat.visual.focus.length).toBeGreaterThan(0);
      for (const mesh of cat.visual.focus) {
        const key = canon(mesh);
        expect(allCanon.has(key) || virtualTargets.has(key)).toBe(true);
      }
    }
  });

  it('enforces conservative wording rules without forbidden causal/shaming/dosing terms', () => {
    const blob = JSON.stringify(BMI_IMPACT_DATA.categories).toLowerCase();
    expect(blob).not.toMatch(/\bcauses\b|\bobese person\b|\byou have\b|\bdose\b|\bmg\b/);
  });
});
