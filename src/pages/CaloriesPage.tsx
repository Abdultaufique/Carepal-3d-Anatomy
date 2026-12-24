import { Droplets, Flame, Footprints } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppStore } from '../stores/useAppStore';

const CALORIE_WEEK = [
  { day: 'Mon', intake: 1920, burned: 2150 },
  { day: 'Tue', intake: 2050, burned: 2240 },
  { day: 'Wed', intake: 1850, burned: 1980 },
  { day: 'Thu', intake: 2140, burned: 2310 },
  { day: 'Fri', intake: 1990, burned: 2100 },
  { day: 'Sat', intake: 2260, burned: 2420 },
  { day: 'Today', intake: 1880, burned: 2180 },
];

export function CaloriesPage() {
  const { vitals } = useAppStore();

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-3 pb-24 pt-4 sm:px-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
          Calories &amp; Metabolic Balance
        </h1>
        <p className="text-xs text-slate-400">
          Energy intake, active expenditure, and hydration overview
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="glass-card rounded-3xl p-4">
          <div className="flex items-center gap-2 text-amber-400">
            <Flame className="h-4 w-4" />
            <span className="text-xs font-medium text-slate-300">Active Burn</span>
          </div>
          <div className="mt-1 text-2xl font-bold text-white">2,180 kcal</div>
          <div className="text-[11px] text-slate-400">Target: 2,100 kcal</div>
        </div>

        <div className="glass-card rounded-3xl p-4">
          <div className="flex items-center gap-2 text-[#1E88FF]">
            <Footprints className="h-4 w-4" />
            <span className="text-xs font-medium text-slate-300">Steps Today</span>
          </div>
          <div className="mt-1 text-2xl font-bold text-white">
            {vitals.steps.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-400">Linked to skeletal activity</div>
        </div>

        <div className="glass-card rounded-3xl p-4">
          <div className="flex items-center gap-2 text-sky-400">
            <Droplets className="h-4 w-4" />
            <span className="text-xs font-medium text-slate-300">Renal Output</span>
          </div>
          <div className="mt-1 text-2xl font-bold text-white">{vitals.urineOutput} L</div>
          <div className="text-[11px] text-slate-400">Hydration indicator</div>
        </div>
      </div>

      <div className="glass-card rounded-3xl p-4">
        <h2 className="text-sm font-semibold text-white">7-Day Calorie Balance</h2>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={CALORIE_WEEK}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
              <XAxis dataKey="day" stroke="#94A3B8" fontSize={12} />
              <YAxis stroke="#94A3B8" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0B1733',
                  borderColor: 'rgba(255,255,255,0.15)',
                  borderRadius: '12px',
                  color: '#F8FAFC',
                }}
              />
              <Bar dataKey="intake" name="Intake (kcal)" fill="#38BDF8" radius={[6, 6, 0, 0]} />
              <Bar dataKey="burned" name="Burned (kcal)" fill="#1E88FF" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
