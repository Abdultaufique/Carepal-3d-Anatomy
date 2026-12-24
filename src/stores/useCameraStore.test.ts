import { describe, expect, it } from 'vitest';
import { computeFitCameraPosition, useCameraStore } from './useCameraStore';

describe('useCameraStore & camera presets', () => {
  it('computes distinct directional positions for Front, Back, Left, Right, Top, Reset', () => {
    useCameraStore.getState().setBoundsAndFit(
      { center: [0, 0.9, 0], size: [0.7, 1.8, 0.35] },
      false
    );

    useCameraStore.getState().setPreset('front');
    expect(useCameraStore.getState().position[2]).toBeGreaterThan(1.5);

    useCameraStore.getState().setPreset('back');
    expect(useCameraStore.getState().position[2]).toBeLessThan(-1.5);

    useCameraStore.getState().setPreset('left');
    expect(useCameraStore.getState().position[0]).toBeLessThan(-1.5);

    useCameraStore.getState().setPreset('right');
    expect(useCameraStore.getState().position[0]).toBeGreaterThan(1.5);

    useCameraStore.getState().setPreset('top');
    expect(useCameraStore.getState().position[1]).toBeGreaterThan(2.0);

    useCameraStore.getState().resetView();
    expect(useCameraStore.getState().preset).toBe('reset');
    expect(useCameraStore.getState().region).toBe('full');
  });

  it('frames full body height inside FOV with ~18% padding', () => {
    const fit = computeFitCameraPosition([0, 0.9, 0], [0.7, 1.8, 0.35], [0, 0, 1], 42, 1, 1.18);
    expect(fit.distance).toBeGreaterThan(2.4);
    expect(fit.target).toEqual([0, 0.9, 0]);
  });
});
