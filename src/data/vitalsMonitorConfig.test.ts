import { describe, expect, it } from 'vitest';
import {
  evaluateMonitorStatus,
  getMonitorHighlights,
  VITAL_MONITOR_CONFIGS,
} from './vitalsMonitorConfig';

describe('vitalsMonitorConfig', () => {
  it('defines all 9 vitals with valid slider limits and reference ranges', () => {
    expect(VITAL_MONITOR_CONFIGS).toHaveLength(9);
    for (const cfg of VITAL_MONITOR_CONFIGS) {
      expect(cfg.sliderMin).toBeLessThan(cfg.sliderMax);
      expect(cfg.refMin).toBeLessThanOrEqual(cfg.refMax);
      expect(cfg.maleMeshes.length).toBeGreaterThan(0);
      expect(cfg.femaleMeshes.length).toBeGreaterThan(0);
    }
  });

  it('evaluates low, normal, and high statuses distinctly from slider bounds', () => {
    const sysCfg = VITAL_MONITOR_CONFIGS.find((c) => c.id === 'systolicBp')!;
    expect(evaluateMonitorStatus(80, sysCfg).kind).toBe('low');
    expect(evaluateMonitorStatus(120, sysCfg).kind).toBe('normal');
    expect(evaluateMonitorStatus(150, sysCfg).kind).toBe('high');
  });

  it('returns sex-specific highlights when a vital is selected and empty when none is selected', () => {
    const base = Object.fromEntries(
      VITAL_MONITOR_CONFIGS.map((c) => [c.id, c.defaultPreview])
    ) as Record<(typeof VITAL_MONITOR_CONFIGS)[number]['id'], number>;

    expect(getMonitorHighlights(null, base, 'male').highlightMeshes).toHaveLength(0);
    expect(getMonitorHighlights('heartRate', base, 'male').highlightMeshes).toContain('Left ventricle');
    expect(getMonitorHighlights('heartRate', base, 'female').highlightMeshes).toContain('heart');
    expect(getMonitorHighlights('urineOutput', base, 'female').highlightMeshes).toContain('bladder');
  });
});
