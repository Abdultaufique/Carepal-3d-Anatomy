import { describe, expect, it } from 'vitest';
import { classifyBloodPressure, evaluateBpSimulation } from './bloodPressureSimulation';

describe('bloodPressureSimulation', () => {
  it('classifies the 4 required visualization fixtures accurately', () => {
    expect(classifyBloodPressure(120, 80)).toBe('normal');
    expect(classifyBloodPressure(85, 55)).toBe('low');
    expect(classifyBloodPressure(150, 95)).toBe('elevated');
    expect(classifyBloodPressure(180, 120)).toBe('severe_high');
  });

  it('produces distinct male and female mesh overrides and urgent warnings for 180/120', () => {
    const maleHigh = evaluateBpSimulation(180, 120, 'immediate', 'male', 'heart');
    const femaleHigh = evaluateBpSimulation(180, 120, 'immediate', 'female', 'heart');
    expect(maleHigh.urgentWarning).toBeTruthy();
    expect(maleHigh.meshOverrides['Left ventricle']).toBeDefined();
    expect(femaleHigh.meshOverrides['heart']).toBeDefined();
  });

  it('keeps long-term scenario text distinct from immediate response for elevated BP', () => {
    const imm = evaluateBpSimulation(150, 95, 'immediate', 'male', 'heart');
    const lt = evaluateBpSimulation(150, 95, 'long_term', 'male', 'heart');
    expect(imm.organNotes.heart.immediate).not.toBe(lt.organNotes.heart.longTerm);
  });
});
