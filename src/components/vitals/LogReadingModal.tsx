import { RotateCcw, X } from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';
import { evaluateVitalStatus, STATUS_COLORS, VITAL_CONFIGS } from '../../utils/vitalsEvaluator';

interface LogReadingModalProps {
  open: boolean;
  onClose: () => void;
}

export function LogReadingModal({ open, onClose }: LogReadingModalProps) {
  const { vitals, updateVital, resetVitals } = useAppStore();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-reading-title"
    >
      <div className="glass-card max-h-[88vh] w-full max-w-2xl overflow-hidden rounded-3xl border border-white/15 bg-[#08132B]/95">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 id="log-reading-title" className="text-lg font-semibold text-white">
              Log Reading (CarePal Vitals)
            </h2>
            <p className="text-xs text-slate-400">
              Adjust values to see live 3D organ glow &amp; heartbeat changes.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetVitals}
              className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="max-h-[68vh] space-y-3 overflow-y-auto p-5">
          {VITAL_CONFIGS.map((cfg) => {
            const val = vitals[cfg.key];
            const status = evaluateVitalStatus(val, cfg);
            const color = STATUS_COLORS[status];

            return (
              <div
                key={cfg.key}
                className="rounded-2xl border border-white/10 bg-white/5 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-white">
                        {cfg.label}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${color.bgClass} ${color.textClass}`}
                      >
                        {color.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Normal range: {cfg.normalMin}–{cfg.normalMax} {cfg.unit}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={cfg.minInput}
                      max={cfg.maxInput}
                      step={cfg.step}
                      value={val}
                      onChange={(e) => {
                        const parsed = Number(e.target.value);
                        if (!Number.isNaN(parsed)) updateVital(cfg.key, parsed);
                      }}
                      className="w-24 rounded-xl border border-white/15 bg-slate-900 px-2.5 py-1 text-right text-sm font-semibold text-white outline-none focus:border-[#1E88FF]"
                    />
                    <span className="w-12 text-xs text-slate-400">{cfg.unit}</span>
                  </div>
                </div>

                <input
                  type="range"
                  min={cfg.minInput}
                  max={cfg.maxInput}
                  step={cfg.step}
                  value={val}
                  onChange={(e) => updateVital(cfg.key, Number(e.target.value))}
                  className="mt-2.5 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-[#1E88FF]"
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
