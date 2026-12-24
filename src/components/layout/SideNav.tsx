import {
  BarChart3,
  ClipboardList,
  HeartPulse,
  Pill,
  Settings,
  Stethoscope,
  Users,
} from 'lucide-react';
import { I18N } from '../../data/i18n';
import { useAppStore } from '../../stores/useAppStore';
import type { NavTab } from '../../types';
import { CarePalLogo } from '../ui/CarePalLogo';

export function SideNav() {
  const { activeTab, setActiveTab, language } = useAppStore();
  const t = I18N[language];

  const items: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'nurse', label: 'Patient Data', icon: ClipboardList },
    { id: 'records', label: 'Records', icon: Users },
    { id: 'organs', label: t.organs, icon: HeartPulse },
    { id: 'treat', label: t.treat, icon: Pill },
    { id: 'cases', label: t.cases, icon: Stethoscope },
    { id: 'insights', label: t.insights, icon: BarChart3 },
    { id: 'settings', label: t.settings, icon: Settings },
  ];

  return (
    <aside
      aria-label="Desktop Navigation"
      className="hidden lg:flex w-52 shrink-0 flex-col border-r border-white/10 bg-[#05080F]/95 px-3 py-4"
    >
      <div className="mb-6 px-2">
        <CarePalLogo size="md" subtitle="Medical 3D Anatomy" />
      </div>

      <nav className="flex-1 space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            activeTab === item.id ||
            (item.id === 'insights' &&
              (activeTab === 'services' || activeTab === 'calories'));
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-[#1E88FF] ${
                active
                  ? 'bg-[#1E88FF]/20 text-white border border-[#1E88FF]/40'
                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'text-[#1E88FF]' : ''}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
