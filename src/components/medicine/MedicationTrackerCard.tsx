import { Bell, BellOff, CheckCircle2, Circle, Clock } from 'lucide-react';
import { useState } from 'react';
import { useAppStore } from '../../stores/useAppStore';

export function MedicationTrackerCard() {
  const { medDoses, toggleDoseStatus, toggleDoseReminder, setSelectedMedicineId } =
    useAppStore();
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  const filtered = medDoses.filter((d) =>
    filter === 'all' ? true : d.status === filter
  );
  const completedCount = medDoses.filter((d) => d.status === 'completed').length;

  return (
    <div className="glass-card rounded-3xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-white">Medication Tracker</h3>
          <p className="text-[11px] text-slate-400">
            {completedCount}/{medDoses.length} daily doses completed
          </p>
        </div>

        <div className="flex rounded-xl border border-white/10 bg-slate-900/70 p-0.5 text-[11px]">
          {(['all', 'active', 'completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-2.5 py-1 font-medium capitalize transition ${
                filter === tab
                  ? 'bg-[#1E88FF] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 space-y-2">
        {filtered.map((dose) => (
          <div
            key={dose.id}
            className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-2.5"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => toggleDoseStatus(dose.id)}
                aria-label={`Mark ${dose.name} as ${dose.status === 'active' ? 'completed' : 'active'}`}
                className="shrink-0 text-[#1E88FF]"
              >
                {dose.status === 'completed' ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                ) : (
                  <Circle className="h-5 w-5 text-slate-400 hover:text-[#1E88FF]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setSelectedMedicineId(dose.medicineId)}
                className="text-left min-w-0"
              >
                <div
                  className={`truncate text-xs font-semibold ${
                    dose.status === 'completed'
                      ? 'text-slate-400 line-through'
                      : 'text-white'
                  }`}
                >
                  {dose.name}
                </div>
                <div className="flex items-center gap-2 text-[11px] text-slate-400">
                  <span>{dose.dosage}</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {dose.scheduledTime}
                  </span>
                </div>
              </button>
            </div>

            <button
              type="button"
              onClick={() => toggleDoseReminder(dose.id)}
              aria-label={`Toggle reminder for ${dose.name}`}
              className={`rounded-xl p-1.5 transition ${
                dose.reminderEnabled
                  ? 'bg-[#1E88FF]/15 text-[#60B5FF]'
                  : 'bg-white/5 text-slate-500'
              }`}
            >
              {dose.reminderEnabled ? (
                <Bell className="h-4 w-4" />
              ) : (
                <BellOff className="h-4 w-4" />
              )}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
