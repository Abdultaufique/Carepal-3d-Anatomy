import type { PatientSex } from '../types';
import {
  type BodyViewMode,
  type LayerPresetId,
  type RenderStyle,
  useExplorerStore,
  type ZSystemId,
} from '../stores/useExplorerStore';
import { type CameraPresetId, useCameraStore } from '../stores/useCameraStore';

export interface PatientAnatomyConfig {
  version: 1;
  sex: PatientSex;
  heightCm: number;
  weightKg: number;
  age: number;
  waistCm: number | null;
  hipCm: number | null;
  chestCm: number | null;
  viewMode: BodyViewMode;
  activeLayerPreset: LayerPresetId;
  systemsVisible: Record<ZSystemId, boolean>;
  skinOpacity: number;
  xrayAmount: number;
  renderStyle: RenderStyle;
  arteriesVisible: boolean;
  veinsVisible: boolean;
  isolateOrgan: string | null;
  selectedOrganMesh: string | null;
  selectedOrganSystem: ZSystemId | null;
  cameraPreset: CameraPresetId | null;
}

export function captureCurrentAnatomyConfig(patient: {
  sex: PatientSex;
  heightCm: number;
  weightKg: number;
  age: number;
  waistCm?: number | null;
  hipCm?: number | null;
  chestCm?: number | null;
}): PatientAnatomyConfig {
  const exp = useExplorerStore.getState();
  const cam = useCameraStore.getState();
  return {
    version: 1,
    sex: patient.sex,
    heightCm: patient.heightCm,
    weightKg: patient.weightKg,
    age: patient.age,
    waistCm: patient.waistCm ?? null,
    hipCm: patient.hipCm ?? null,
    chestCm: patient.chestCm ?? null,
    viewMode: exp.viewMode,
    activeLayerPreset: exp.activeLayerPreset,
    systemsVisible: { ...exp.systemsVisible },
    skinOpacity: exp.skinOpacity,
    xrayAmount: exp.xrayAmount,
    renderStyle: exp.renderStyle,
    arteriesVisible: exp.arteriesVisible,
    veinsVisible: exp.veinsVisible,
    isolateOrgan: exp.isolateOrgan,
    selectedOrganMesh: exp.selectedOrganMesh,
    selectedOrganSystem: exp.selectedOrganSystem,
    cameraPreset: cam.preset,
  };
}

export function parseAnatomyConfig(raw: string | null | undefined): PatientAnatomyConfig | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PatientAnatomyConfig>;
    if (!parsed || parsed.version !== 1 || !parsed.systemsVisible) return null;
    return parsed as PatientAnatomyConfig;
  } catch {
    return null;
  }
}

export function applyAnatomyConfigToStores(cfg: PatientAnatomyConfig | null | undefined): void {
  if (!cfg) return;
  const exp = useExplorerStore.getState();
  if (cfg.activeLayerPreset) {
    exp.setLayerPreset(cfg.activeLayerPreset);
  }
  if (cfg.viewMode) {
    exp.setViewMode(cfg.viewMode);
  }
  if (cfg.systemsVisible) {
    for (const [k, v] of Object.entries(cfg.systemsVisible)) {
      exp.setSystemVisible(k as ZSystemId, Boolean(v));
    }
  }
  if (typeof cfg.skinOpacity === 'number') {
    exp.setSkinOpacity(cfg.skinOpacity);
  }
  if (typeof cfg.xrayAmount === 'number') {
    exp.setXrayAmount(cfg.xrayAmount);
  }
  if (cfg.renderStyle) {
    useExplorerStore.setState({ renderStyle: cfg.renderStyle });
  }
  if (typeof cfg.arteriesVisible === 'boolean') {
    exp.setArteriesVisible(cfg.arteriesVisible);
  }
  if (typeof cfg.veinsVisible === 'boolean') {
    exp.setVeinsVisible(cfg.veinsVisible);
  }
  exp.setIsolateOrgan(cfg.isolateOrgan ?? null);
  exp.selectOrganMesh(cfg.selectedOrganMesh ?? null, cfg.selectedOrganSystem ?? null);

  if (cfg.cameraPreset) {
    useCameraStore.getState().setPreset(cfg.cameraPreset);
  }
}
