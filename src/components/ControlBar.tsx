import {
  Activity,
  Droplets,
  HeartPulse,
  RotateCcw,
  Utensils,
  Wind,
} from 'lucide-react';
import { useCameraStore } from '../stores/useCameraStore';
import { useExplorerStore } from '../stores/useExplorerStore';

export function ControlBar() {
  const {
    resetExplorer,
    heartbeatOn,
    toggleHeartbeat,
    bloodOn,
    toggleBlood,
    breathingOn,
    toggleBreathing,
    digestionOn,
    toggleDigestion,
    renderStyle,
    cycleRenderStyle,
  } = useExplorerStore();

  const { resetView } = useCameraStore();

  const toggleChips = [
    { label: 'Heartbeat', active: heartbeatOn, onClick: toggleHeartbeat, icon: HeartPulse },
    { label: 'Blood', active: bloodOn, onClick: toggleBlood, icon: Droplets },
    { label: 'Breathing', active: breathingOn, onClick: toggleBreathing, icon: Wind },
    { label: 'Digestion', active: digestionOn, onClick: toggleDigestion, icon: Utensils },
  ];

  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-white/12 bg-[#081124]/92 px-3 py-2 text-slate-200 shadow-xl backdrop-blur-md">
      <button
        type="button"
        onClick={() => {
          resetExplorer();
          resetView();
        }}
        className="flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#1E88FF]"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Reset
      </button>

      {toggleChips.map((chip) => {
        const Icon = chip.icon;
        return (
          <button
            key={chip.label}
            type="button"
            onClick={chip.onClick}
            aria-pressed={chip.active}
            className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition ${
              chip.active
                ? 'border-[#1E88FF]/45 bg-[#1E88FF]/20 text-sky-200'
                : 'border-transparent bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{chip.label}</span>
          </button>
        );
      })}

      <button
        type="button"
        onClick={cycleRenderStyle}
        className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-100 hover:border-[#1E88FF]"
        title="Cycle Realistic / X-Ray / Wireframe"
      >
        <Activity className="h-3.5 w-3.5 text-[#1E88FF]" />
        <span className="capitalize">{renderStyle}</span>
      </button>
    </div>
  );
}
