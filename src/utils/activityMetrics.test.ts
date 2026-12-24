import { describe, expect, it } from 'vitest';
import systemsJson from '../../public/models/systems.json';
import { EFFECTS_MAP } from '../data/effectsMap';
import { useAppStore } from '../stores/useAppStore';
import { computeActivityMetrics } from './activityMetrics';

const MUSCLE_AND_SKELETON_MESHES = new Set([
  ...systemsJson.muscles,
  ...systemsJson.skeleton,
]);

describe('Activity & Step Count 3D connection', () => {
  it('computes low, moderate, and capped 100% goal completion accurately', () => {
    const low = computeActivityMetrics({
      dailySteps: 800,
      dailyGoal: 8000,
      cadenceSpm: null,
      activeMinutes: 10,
      weightKg: 70,
    });
    expect(low.completionPercentage).toBe(10);
    expect(low.activityLevel).toBe('Resting / Low');

    const mod = computeActivityMetrics({
      dailySteps: 5200,
      dailyGoal: 8000,
      cadenceSpm: 100,
      activeMinutes: 40,
      weightKg: 70,
    });
    expect(mod.completionPercentage).toBe(65);
    expect(mod.activityLevel).toBe('Moderate Activity');
    expect(mod.cadenceSpm).toBe(100);

    const over = computeActivityMetrics({
      dailySteps: 12500,
      dailyGoal: 8000,
      cadenceSpm: 115,
      activeMinutes: 85,
      weightKg: 70,
    });
    expect(over.completionPercentage).toBe(100);
    expect(over.dailySteps).toBe(12500);
    expect(over.activityLevel).toBe('Active Goal Met');
  });

  it('targets only verified bilateral lower-body muscles and skeletal joints in effectsMap', () => {
    const stepsFx = EFFECTS_MAP.steps;
    expect(stepsFx).toBeDefined();
    const names = stepsFx!.organMeshNames;
    expect(names.length).toBeGreaterThanOrEqual(20);
    for (const m of names) {
      expect(MUSCLE_AND_SKELETON_MESHES.has(m)).toBe(true);
    }
    expect(names.some((n) => n.endsWith('.l'))).toBe(true);
    expect(names.some((n) => n.endsWith('.r'))).toBe(true);
    expect(names).not.toContain('Left ventricle');
    expect(names).not.toContain('Right ventricle');
  });

  it('synchronizes dailyStepGoal, walkingCadenceSpm, and activeMinutes in useAppStore', () => {
    const store = useAppStore.getState();
    store.updateVital('steps', 6400);
    store.setDailyStepGoal(10000);
    store.setWalkingCadenceSpm(108);
    store.setActiveMinutes(48);

    const next = useAppStore.getState();
    expect(next.vitals.steps).toBe(6400);
    expect(next.dailyStepGoal).toBe(10000);
    expect(next.walkingCadenceSpm).toBe(108);
    expect(next.activeMinutes).toBe(48);
  });
});
