import { X } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppStore } from '../../stores/useAppStore';
import { evaluateVitalStatus, getVitalConfig, STATUS_COLORS } from '../../utils/vitalsEvaluator';

export function VitalTrendModal() {
  const { selectedVitalChart, setSelectedVitalChart, vitalHistory, vitals } =
    useAppStore();

  if (!selectedVitalChart) return null;

  const cfg = getVitalConfig(selectedVitalChart);
  const data = vitalHistory[selectedVitalChart] || [];
  const currentVal = vitals[selectedVitalChart];
  const status = evaluateVitalStatus(currentVal, cfg);
  const color = STATUS_COLORS[status];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="glass-card w-full max-w-lg rounded-3xl border border-white/15 bg-[#08132B]/95 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-[#1E88FF]">
              7-Day Trend • {cfg.category}
            </span>
            <h3 className="text-lg font-bold text-white">{cfg.label}</h3>
            <p className="mt-0.5 text-xs text-slate-400">{cfg.description}</p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedVitalChart(null)}
            aria-label="Close trend chart"
            className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5">
          <div>
            <span className="text-xs text-slate-400">Latest Reading</span>
            <div className="text-xl font-bold text-white">
              {currentVal} <span className="text-xs font-normal text-slate-400">{cfg.unit}</span>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${color.bgClass} ${color.textClass}`}
          >
            {color.label} (Ref: {cfg.normalMin}–{cfg.normalMax})
          </span>
        </div>

        <div className="mt-4 h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="vitalFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={color.hex} stopOpacity={0.45} />
                  <stop offset="95%" stopColor={color.hex} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
              <XAxis dataKey="day" stroke="#94A3B8" fontSize={12} />
              <YAxis stroke="#94A3B8" fontSize={12} domain={['auto', 'auto']} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0B1733',
                  borderColor: 'rgba(255,255,255,0.15)',
                  borderRadius: '12px',
                  color: '#F8FAFC',
                }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke={color.hex}
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#vitalFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
