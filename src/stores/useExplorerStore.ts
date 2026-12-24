import { create } from 'zustand';
import { isVerifiedInternalOrgan } from '../data/anatomyRegistry';

export type ZSystemId =
  | 'organs'
  | 'skeleton'
  | 'vessels'
  | 'muscles'
  | 'arm_right'
  | 'mouth_throat'
  | 'nervous'
  | 'ear'
  | 'repro_male'
  | 'skin';

export type BodyViewMode = 'muscles' | 'internal' | 'skeleton';
export type LayerPresetId =
  | 'external'
  | 'internal_organs'
  | 'muscles'
  | 'skeleton'
  | 'arteries'
  | 'veins'
  | 'nervous'
  | 'respiratory'
  | 'digestive'
  | 'urinary'
  | 'reproductive'
  | 'full'
  | 'head_neck';
export type RenderStyle = 'realistic' | 'xray' | 'wireframe';
export type RenderQuality = 'low' | 'med' | 'high';

export interface ZSystemConfig {
  id: ZSystemId;
  label: string;
  url: string;
  color: string;
}

export const Z_SYSTEMS: ZSystemConfig[] = [
  { id: 'organs', label: 'Organs', url: '/models/organs.glb', color: '#EC4899' },
  { id: 'skeleton', label: 'Skeleton', url: '/models/skeleton.glb', color: '#E2E8F0' },
  { id: 'vessels', label: 'Vessels', url: '/models/vessels.glb', color: '#EF4444' },
  { id: 'muscles', label: 'Muscles', url: '/models/muscles.glb', color: '#F43F5E' },
  { id: 'arm_right', label: 'Right Arm Rig', url: '/models/arm_right.glb', color: '#FB7185' },
  { id: 'mouth_throat', label: 'Mouth & Throat', url: '/models/mouth_throat.glb', color: '#F472B6' },
  { id: 'nervous', label: 'Nervous', url: '/models/nervous.glb', color: '#FBBF24' },
  { id: 'ear', label: 'Ear / Cochlea', url: '/models/ear.glb', color: '#A78BFA' },
  { id: 'repro_male', label: 'Pelvic / Repro', url: '/models/repro_male.glb', color: '#38BDF8' },
  { id: 'skin', label: 'Skin Shell', url: '/models/skin.glb', color: '#60A5FA' },
];

export const FEATURED_Z_ORGANS: {
  meshName: string;
  label: string;
  system: ZSystemId;
  description: string;
}[] = [
  { meshName: 'Left ventricle', label: 'Heart (Left Ventricle)', system: 'organs', description: 'Pumps oxygenated blood into the ascending aorta and systemic circulation.' },
  { meshName: 'Superior lobe of right lung', label: 'Right Lung (Superior Lobe)', system: 'organs', description: 'Upper lobe of the 3-lobed right lung performing alveolar gas exchange.' },
  { meshName: 'Superior lobe of left lung', label: 'Left Lung (Superior Lobe)', system: 'organs', description: 'Upper lobe of the 2-lobed left lung.' },
  { meshName: 'Liver', label: 'Liver', system: 'organs', description: 'Regulates glucose storage, metabolism, bile synthesis, and detoxification.' },
  { meshName: 'Stomach', label: 'Stomach', system: 'organs', description: 'Muscular gastric chamber dissolving oral tablets and initiating digestion.' },
  { meshName: 'Oesophagus', label: 'Oesophagus', system: 'organs', description: 'Muscular tube transporting swallowed tablets/food behind the trachea to the stomach.' },
  { meshName: 'Jejunum', label: 'Small Intestine (Jejunum)', system: 'organs', description: 'Coiled primary site of nutrient and oral medication absorption.' },
  { meshName: 'Transverse colon', label: 'Large Intestine (Colon)', system: 'organs', description: 'Frame-shaped colon absorbing water and electrolytes.' },
  { meshName: 'Pancreas', label: 'Pancreas', system: 'organs', description: 'Secretes insulin and digestive enzymes to regulate blood glucose.' },
  { meshName: 'Spleen', label: 'Spleen', system: 'organs', description: 'Filters blood cells and supports immune response.' },
  { meshName: 'Kidney.r', label: 'Right Kidney', system: 'organs', description: 'Retroperitoneal organ filtering plasma and feeding urine into the right ureter.' },
  { meshName: 'Kidney.l', label: 'Left Kidney', system: 'organs', description: 'Filters plasma waste and regulates fluid and blood pressure balance.' },
  { meshName: 'Ureter.r', label: 'Right Ureter', system: 'organs', description: 'Propels urine from renal pelvis to urinary bladder; primary path for kidney stones.' },
  { meshName: 'Urinary bladder', label: 'Urinary Bladder', system: 'organs', description: 'Expandable reservoir storing urine prior to urethral exit.' },
  { meshName: 'Urethra', label: 'Urethra', system: 'organs', description: 'Outlet duct carrying urine from the bladder out of the body.' },
  { meshName: 'Cochlea.r', label: 'Right Cochlea', system: 'ear', description: 'Spiral inner-ear sensory organ converting sound vibrations into neural signals.' },
];

interface ExplorerState {
  // 3-way anatomical view mode: Muscles | Internal (default) | Skeleton
  viewMode: BodyViewMode;
  setViewMode: (mode: BodyViewMode) => void;

  // 8-preset shared anatomical layer selector
  activeLayerPreset: LayerPresetId;
  setLayerPreset: (preset: LayerPresetId) => void;
  arteriesVisible: boolean;
  veinsVisible: boolean;
  setArteriesVisible: (visible: boolean) => void;
  setVeinsVisible: (visible: boolean) => void;

  // System layer visibility (lazy-loads GLB when first turned ON)
  systemsVisible: Record<ZSystemId, boolean>;
  systemsMounted: Record<ZSystemId, boolean>;
  skinOpacity: number;
  fatLayerVisible: boolean;
  xrayAmount: number; // 0..1
  isolateOrgan: string | null;
  selectedOrganMesh: string | null;
  selectedOrganSystem: ZSystemId | null;

  toggleSystem: (sys: ZSystemId) => void;
  setSystemVisible: (sys: ZSystemId, visible: boolean) => void;
  setSkinOpacity: (opacity: number) => void;
  toggleFatLayer: () => void;
  setFatLayerVisible: (visible: boolean) => void;
  setXrayAmount: (amount: number) => void;
  setIsolateOrgan: (meshName: string | null) => void;
  selectOrganMesh: (meshName: string | null, system?: ZSystemId | null) => void;

  // Conditions Simulator (unified with Treatment Script Engine)
  activeConditionId: string | null;
  medicineTriggered: boolean;
  simProgress: number;
  simPlaying: boolean;
  simSpeed: 0.5 | 1 | 2;
  selectCondition: (id: string | null) => void;
  triggerMedicine: () => void;
  setSimProgress: (p: number) => void;
  setSimPlaying: (playing: boolean) => void;
  setSimSpeed: (speed: 0.5 | 1 | 2) => void;

  // Bottom Control Bar
  showLabels: boolean;
  toggleLabels: () => void;
  heartbeatOn: boolean;
  toggleHeartbeat: () => void;
  bloodOn: boolean;
  toggleBlood: () => void;
  breathingOn: boolean;
  toggleBreathing: () => void;
  digestionOn: boolean;
  toggleDigestion: () => void;
  renderStyle: RenderStyle;
  cycleRenderStyle: () => void;
  renderQuality: RenderQuality;
  setRenderQuality: (q: RenderQuality) => void;

  resetExplorer: () => void;
}

const DEFAULT_SYSTEMS: Record<ZSystemId, boolean> = {
  organs: true,
  skeleton: true,
  vessels: false, // Vessels OFF by default in Internal mode to avoid clutter over organs
  muscles: false, // Muscles OFF by default in Internal mode (shown in Muscles mode)
  arm_right: false, // Activated automatically when skeleton/muscles/vessels/nervous are active
  mouth_throat: false, // Activated in Head & Neck Detail or oral simulations
  nervous: false,
  ear: false, // Activated in Head & Neck Detail or Hearing focus
  repro_male: false,
  skin: true, // Translucent skin shell ON in Internal mode (opacity ~0.14)
};

const VIEW_MODE_SYSTEMS: Record<BodyViewMode, Partial<Record<ZSystemId, boolean>>> = {
  muscles: { muscles: true, arm_right: false, mouth_throat: false, skeleton: false, organs: false, vessels: false, nervous: false, ear: false, skin: false },
  internal: { muscles: false, arm_right: false, mouth_throat: false, skeleton: true, organs: true, vessels: false, nervous: false, ear: false, skin: true },
  skeleton: { muscles: false, arm_right: false, mouth_throat: false, skeleton: true, organs: false, vessels: false, nervous: false, ear: false, skin: false },
};

export const LAYER_PRESETS: Record<
  LayerPresetId,
  {
    label: string;
    viewMode: BodyViewMode;
    skinOpacity?: number;
    arteriesVisible?: boolean;
    veinsVisible?: boolean;
    systems: Record<ZSystemId, boolean>;
  }
> = {
  external: {
    label: 'External Body',
    viewMode: 'internal',
    skinOpacity: 1.0,
    systems: {
      organs: false,
      skeleton: false,
      vessels: false,
      muscles: false,
      arm_right: false,
      mouth_throat: false,
      nervous: false,
      ear: false,
      repro_male: false,
      skin: true,
    },
  },
  internal_organs: {
    label: 'Internal Organs',
    viewMode: 'internal',
    skinOpacity: 0,
    systems: {
      organs: true,
      skeleton: false,
      vessels: false,
      muscles: false,
      arm_right: false,
      mouth_throat: false,
      nervous: false,
      ear: false,
      repro_male: false,
      skin: false,
    },
  },
  muscles: {
    label: 'Muscles Only',
    viewMode: 'muscles',
    skinOpacity: 0,
    systems: {
      organs: false,
      skeleton: false,
      vessels: false,
      muscles: true,
      arm_right: false,
      mouth_throat: false,
      nervous: false,
      ear: false,
      repro_male: false,
      skin: false,
    },
  },
  skeleton: {
    label: 'Skeleton Only',
    viewMode: 'skeleton',
    skinOpacity: 0,
    systems: {
      organs: false,
      skeleton: true,
      vessels: false,
      muscles: false,
      arm_right: false,
      mouth_throat: false,
      nervous: false,
      ear: false,
      repro_male: false,
      skin: false,
    },
  },
  arteries: {
    label: 'Arteries Only',
    viewMode: 'internal',
    skinOpacity: 0,
    arteriesVisible: true,
    veinsVisible: false,
    systems: {
      organs: false,
      skeleton: false,
      vessels: true,
      muscles: false,
      arm_right: false,
      mouth_throat: false,
      nervous: false,
      ear: false,
      repro_male: false,
      skin: false,
    },
  },
  veins: {
    label: 'Veins Only',
    viewMode: 'internal',
    skinOpacity: 0,
    arteriesVisible: false,
    veinsVisible: true,
    systems: {
      organs: false,
      skeleton: false,
      vessels: true,
      muscles: false,
      arm_right: false,
      mouth_throat: false,
      nervous: false,
      ear: false,
      repro_male: false,
      skin: false,
    },
  },
  nervous: {
    label: 'Nervous System',
    viewMode: 'internal',
    skinOpacity: 0,
    systems: {
      organs: false,
      skeleton: false,
      vessels: false,
      muscles: false,
      arm_right: false,
      mouth_throat: false,
      nervous: true,
      ear: false,
      repro_male: false,
      skin: false,
    },
  },
  respiratory: {
    label: 'Respiratory',
    viewMode: 'internal',
    skinOpacity: 0,
    systems: {
      organs: true,
      skeleton: false,
      vessels: false,
      muscles: false,
      arm_right: false,
      mouth_throat: true,
      nervous: false,
      ear: false,
      repro_male: false,
      skin: false,
    },
  },
  digestive: {
    label: 'Digestive',
    viewMode: 'internal',
    skinOpacity: 0,
    systems: {
      organs: true,
      skeleton: false,
      vessels: false,
      muscles: false,
      arm_right: false,
      mouth_throat: true,
      nervous: false,
      ear: false,
      repro_male: false,
      skin: false,
    },
  },
  urinary: {
    label: 'Urinary',
    viewMode: 'internal',
    skinOpacity: 0,
    systems: {
      organs: true,
      skeleton: false,
      vessels: false,
      muscles: false,
      arm_right: false,
      mouth_throat: false,
      nervous: false,
      ear: false,
      repro_male: false,
      skin: false,
    },
  },
  reproductive: {
    label: 'Reproductive',
    viewMode: 'internal',
    skinOpacity: 0,
    systems: {
      organs: false,
      skeleton: false,
      vessels: false,
      muscles: false,
      arm_right: false,
      mouth_throat: false,
      nervous: false,
      ear: false,
      repro_male: true,
      skin: false,
    },
  },
  full: {
    label: 'Full Anatomy',
    viewMode: 'internal',
    skinOpacity: 0.16,
    arteriesVisible: true,
    veinsVisible: true,
    systems: {
      organs: true,
      skeleton: true,
      vessels: true,
      muscles: false,
      arm_right: false,
      mouth_throat: false,
      nervous: false,
      ear: false,
      repro_male: false,
      skin: true,
    },
  },
  head_neck: {
    label: 'Head & Neck Detail',
    viewMode: 'internal',
    skinOpacity: 0,
    arteriesVisible: true,
    veinsVisible: true,
    systems: {
      organs: true,
      skeleton: true,
      vessels: true,
      muscles: false,
      arm_right: false,
      mouth_throat: true,
      nervous: true,
      ear: true,
      repro_male: false,
      skin: false,
    },
  },
};

export const useExplorerStore = create<ExplorerState>((set) => ({
  viewMode: 'internal',
  activeLayerPreset: 'full',
  arteriesVisible: true,
  veinsVisible: true,
  setArteriesVisible: (arteriesVisible) => set({ arteriesVisible }),
  setVeinsVisible: (veinsVisible) => set({ veinsVisible }),
  setLayerPreset: (activeLayerPreset) =>
    set((s) => {
      const cfg = LAYER_PRESETS[activeLayerPreset];
      const nextMounted = { ...s.systemsMounted };
      for (const k of Object.keys(cfg.systems) as ZSystemId[]) {
        if (cfg.systems[k]) nextMounted[k] = true;
      }
      return {
        activeLayerPreset,
        viewMode: cfg.viewMode,
        systemsVisible: { ...cfg.systems },
        systemsMounted: nextMounted,
        skinOpacity: cfg.skinOpacity !== undefined ? cfg.skinOpacity : s.skinOpacity,
        arteriesVisible:
          cfg.arteriesVisible !== undefined ? cfg.arteriesVisible : s.arteriesVisible,
        veinsVisible: cfg.veinsVisible !== undefined ? cfg.veinsVisible : s.veinsVisible,
        selectedOrganMesh:
          cfg.viewMode === 'internal' && s.selectedOrganMesh && !isVerifiedInternalOrgan(s.selectedOrganMesh)
            ? null
            : s.selectedOrganMesh,
      };
    }),
  setViewMode: (viewMode) =>
    set((s) => {
      const mappedPreset: LayerPresetId =
        viewMode === 'muscles' ? 'muscles' : viewMode === 'skeleton' ? 'skeleton' : 'full';
      const preset = VIEW_MODE_SYSTEMS[viewMode];
      const nextVis = { ...s.systemsVisible, ...preset };
      const nextMounted = { ...s.systemsMounted };
      for (const k of Object.keys(nextVis) as ZSystemId[]) {
        if (nextVis[k]) nextMounted[k] = true;
      }
      return {
        viewMode,
        activeLayerPreset: mappedPreset,
        arteriesVisible: true,
        veinsVisible: true,
        systemsVisible: nextVis,
        systemsMounted: nextMounted,
        selectedOrganMesh:
          viewMode === 'internal' && s.selectedOrganMesh && !isVerifiedInternalOrgan(s.selectedOrganMesh)
            ? null
            : s.selectedOrganMesh,
      };
    }),
  systemsVisible: { ...DEFAULT_SYSTEMS },
  systemsMounted: { ...DEFAULT_SYSTEMS },
  skinOpacity: 0.14,
  fatLayerVisible: true,
  xrayAmount: 0,
  isolateOrgan: null,
  selectedOrganMesh: null,
  selectedOrganSystem: null,

  toggleFatLayer: () => set((s) => ({ fatLayerVisible: !s.fatLayerVisible })),
  setFatLayerVisible: (fatLayerVisible) => set({ fatLayerVisible }),

  toggleSystem: (sys) =>
    set((s) => {
      const nextVis = !s.systemsVisible[sys];
      return {
        systemsVisible: { ...s.systemsVisible, [sys]: nextVis },
        systemsMounted: nextVis ? { ...s.systemsMounted, [sys]: true } : s.systemsMounted,
      };
    }),
  setSystemVisible: (sys, visible) =>
    set((s) => ({
      systemsVisible: { ...s.systemsVisible, [sys]: visible },
      systemsMounted: visible ? { ...s.systemsMounted, [sys]: true } : s.systemsMounted,
    })),
  setSkinOpacity: (rawOpacity) => {
    const skinOpacity = Math.max(0, Math.min(1, rawOpacity));
    set((s) => ({
      skinOpacity,
      systemsVisible: {
        ...s.systemsVisible,
        skin: skinOpacity > 0.01 ? true : s.systemsVisible.skin,
      },
      systemsMounted:
        skinOpacity > 0.01 ? { ...s.systemsMounted, skin: true } : s.systemsMounted,
    }));
  },
  setXrayAmount: (xrayAmount) =>
    set({
      xrayAmount,
      renderStyle: xrayAmount > 0.15 ? 'xray' : 'realistic',
    }),
  setIsolateOrgan: (isolateOrgan) => set({ isolateOrgan }),
  selectOrganMesh: (selectedOrganMesh, system = null) =>
    set({ selectedOrganMesh, selectedOrganSystem: system }),

  activeConditionId: 'kidney-stone',
  medicineTriggered: false,
  simProgress: 0,
  simPlaying: false,
  simSpeed: 1,
  selectCondition: (activeConditionId) =>
    set({
      activeConditionId,
      medicineTriggered: false,
      simProgress: 0,
      simPlaying: false,
    }),
  triggerMedicine: () => set({ medicineTriggered: true, simProgress: 0.02, simPlaying: true }),
  setSimProgress: (simProgress) => set({ simProgress: Math.max(0, Math.min(1, simProgress)) }),
  setSimPlaying: (simPlaying) => set({ simPlaying }),
  setSimSpeed: (simSpeed) => set({ simSpeed }),

  showLabels: false,
  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),
  heartbeatOn: true,
  toggleHeartbeat: () => set((s) => ({ heartbeatOn: !s.heartbeatOn })),
  bloodOn: true,
  toggleBlood: () => set((s) => ({ bloodOn: !s.bloodOn })),
  breathingOn: true,
  toggleBreathing: () => set((s) => ({ breathingOn: !s.breathingOn })),
  digestionOn: false,
  toggleDigestion: () => set((s) => ({ digestionOn: !s.digestionOn })),
  renderStyle: 'realistic',
  cycleRenderStyle: () =>
    set((s) => {
      const next: RenderStyle =
        s.renderStyle === 'realistic'
          ? 'xray'
          : s.renderStyle === 'xray'
            ? 'wireframe'
            : 'realistic';
      return { renderStyle: next, xrayAmount: next === 'xray' ? 0.65 : 0 };
    }),
  renderQuality: typeof window !== 'undefined' && window.innerWidth < 768 ? 'med' : 'high',
  setRenderQuality: (renderQuality) => set({ renderQuality }),

  resetExplorer: () =>
    set({
      viewMode: 'internal',
      activeLayerPreset: 'full',
      arteriesVisible: true,
      veinsVisible: true,
      systemsVisible: { ...DEFAULT_SYSTEMS },
      skinOpacity: 0.14,
      xrayAmount: 0,
      isolateOrgan: null,
      selectedOrganMesh: null,
      selectedOrganSystem: null,
      simPlaying: false,
      simProgress: 0,
      medicineTriggered: false,
      renderStyle: 'realistic',
    }),
}));
