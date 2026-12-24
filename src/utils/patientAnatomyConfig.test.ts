import { describe, expect, it } from 'vitest';
import { useExplorerStore } from '../stores/useExplorerStore';
import {
  applyAnatomyConfigToStores,
  captureCurrentAnatomyConfig,
  parseAnatomyConfig,
} from './patientAnatomyConfig';

describe('patientAnatomyConfig', () => {
  it('captures, serializes, safely parses legacy nulls, and restores body appearance', () => {
    const exp = useExplorerStore.getState();
    exp.setLayerPreset('muscles');
    exp.setSkinOpacity(0.24);
    exp.setXrayAmount(0.35);

    const cfg = captureCurrentAnatomyConfig({
      sex: 'female',
      heightCm: 165,
      weightKg: 62,
      age: 34,
    });
    expect(cfg.version).toBe(1);
    expect(cfg.sex).toBe('female');
    expect(cfg.activeLayerPreset).toBe('muscles');

    const json = JSON.stringify(cfg);
    const parsed = parseAnatomyConfig(json);
    expect(parsed).not.toBeNull();
    expect(parsed?.skinOpacity).toBeCloseTo(0.24);

    // Safe fallback for legacy records
    expect(parseAnatomyConfig(null)).toBeNull();
    expect(parseAnatomyConfig('not-json')).toBeNull();

    // Reset and restore
    exp.resetExplorer();
    expect(useExplorerStore.getState().activeLayerPreset).toBe('full');

    applyAnatomyConfigToStores(parsed);
    expect(useExplorerStore.getState().activeLayerPreset).toBe('muscles');
    expect(useExplorerStore.getState().skinOpacity).toBeCloseTo(0.24);
    expect(useExplorerStore.getState().xrayAmount).toBeCloseTo(0.35);
  });
});
