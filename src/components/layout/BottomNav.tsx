import {
  BarChart3,
  ClipboardList,
  HeartPulse,
  Pill,
  Stethoscope,
} from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';
import type { NavTab } from '../../types';

const PRIMARY_NAV: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'nurse', label: 'Patient Data', icon: ClipboardList },
  { id: 'organs', label: 'Organs', icon: HeartPulse },
  { id: 'treat', label: 'Treat', icon: Pill },
  { id: 'cases', label: 'Clinical Cases', icon: Stethoscope },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
];

export function BottomNav() {
  const { activeTab, setActiveTab } = useAppStore();

  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-white/10 bg-[#05080F]/95 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-2xl lg:hidden"
    >
      <div className="mx-auto grid max-w-2xl grid-cols-5 gap-1 px-1.5 py-1.5 sm:py-2">
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          const active =
            activeTab === item.id ||
            (item.id === 'insights' && (activeTab === 'services' || activeTab === 'calories'));
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-2xl py-1 text-[11px] font-medium transition focus-visible:outline-2 focus-visible:outline-[#1E88FF] ${
                active
                  ? 'bg-[#1E88FF]/20 text-[#60B5FF]'
                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
              }`}
            >
              <Icon className={`h-5 w-5 shrink-0 ${active ? 'text-[#1E88FF]' : ''}`} />
              <span className="max-w-full truncate px-0.5 text-[10px] leading-tight sm:text-[11px]">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
