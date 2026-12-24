import { Eye, Layers, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { useAppStore } from '../../stores/useAppStore';
import {
  LAYER_PRESETS,
  type LayerPresetId,
  useExplorerStore,
  Z_SYSTEMS,
} from '../../stores/useExplorerStore';

const PRESET_ORDER: LayerPresetId[] = [
  'external',
  'internal_organs',
  'muscles',
  'skeleton',
  'arteries',
  'veins',
  'nervous',
  'respiratory',
  'digestive',
  'urinary',
  'reproductive',
  'full',
  'head_neck',
];

export function AnatomyLayerToolbar() {
  const {
    activeLayerPreset,
    setLayerPreset,
    systemsVisible,
    toggleSystem,
    arteriesVisible,
    veinsVisible,
    setArteriesVisible,
    setVeinsVisible,
  } = useExplorerStore();
  const { profile } = useAppStore();

  const [showAdvanced, setShowAdvanced] = useState(false);

  return (
    <div className="glass-card flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/15 px-2.5 py-2 text-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 pr-1 text-[11px] font-semibold text-sky-300">
          <Layers className="h-3.5 w-3.5" />
          Layers:
        </span>
        {PRESET_ORDER.map((id) => {
          const active = activeLayerPreset === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setLayerPreset(id)}
              className={`rounded-xl px-2.5 py-1 text-[11px] font-medium transition ${
                active
                  ? 'bg-[#1E88FF] text-white shadow-sm shadow-[#1E88FF]/30'
                  : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {LAYER_PRESETS[id].label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-1.5">
        {systemsVisible.vessels && (
          <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-1.5 py-0.5">
            <button
              type="button"
              onClick={() => setArteriesVisible(!arteriesVisible)}
              className={`rounded-lg px-2 py-0.5 text-[10px] font-semibold transition ${
                arteriesVisible
                  ? 'bg-red-500/25 text-red-300'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              Arteries
            </button>
            <button
              type="button"
              onClick={() => setVeinsVisible(!veinsVisible)}
              className={`rounded-lg px-2 py-0.5 text-[10px] font-semibold transition ${
                veinsVisible
                  ? 'bg-blue-500/25 text-blue-300'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              Veins
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-medium transition ${
            showAdvanced
              ? 'border-[#1E88FF]/50 bg-[#1E88FF]/20 text-sky-200'
              : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          <Eye className="h-3 w-3" />
          Systems
        </button>

        {activeLayerPreset !== 'full' && (
          <button
            type="button"
            onClick={() => setLayerPreset('full')}
            className="inline-flex items-center gap-1 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/20"
          >
            <RotateCcw className="h-3 w-3" />
            Show Full Body
          </button>
        )}
      </div>

      {activeLayerPreset === 'reproductive' && profile.sex === 'female' && (
        <div className="w-full rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-200">
          Female reproductive GLB (uterus, ovaries, fallopian tubes) is not bundled offline;
          male reproductive meshes are hidden rather than faked.
        </div>
      )}

      {showAdvanced && (
        <div className="flex w-full flex-wrap gap-1.5 border-t border-white/10 pt-2">
          {Z_SYSTEMS.map((sys) => {
            const on = systemsVisible[sys.id];
            return (
              <button
                key={sys.id}
                type="button"
                onClick={() => toggleSystem(sys.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[10px] font-medium transition ${
                  on
                    ? 'border-[#1E88FF]/40 bg-[#1E88FF]/15 text-white'
                    : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-slate-200'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: sys.color }}
                />
                {sys.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
