import { Info, Languages, Moon, ShieldAlert, Sun, User } from 'lucide-react';
import { useState } from 'react';
import { I18N } from '../../data/i18n';
import { useAppStore } from '../../stores/useAppStore';
import { CarePalLogo } from '../ui/CarePalLogo';
import { CreditsModal } from '../ui/CreditsModal';

export function TopDisclaimerBar() {
  const {
    language,
    setLanguage,
    theme,
    toggleTheme,
    profile,
    setActiveTab,
    activeTab,
  } = useAppStore();

  const [creditsOpen, setCreditsOpen] = useState(false);
  const t = I18N[language];

  const pageTitleMap: Record<string, string> = {
    home: 'Patient Data',
    nurse: 'Patient Data',
    body3d: t.body3d,
    treat: t.treat,
    cases: t.cases,
    insights: t.insights,
    settings: t.settings,
    services: 'Services',
    calories: 'Calories',
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#05080F]/90 pt-[env(safe-area-inset-top,0px)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2 px-2.5 py-2 sm:px-6">
          {/* Left: Brand Logo on mobile, Page Title on desktop */}
          <div className="flex items-center gap-2">
            <div className="lg:hidden">
              <CarePalLogo size="sm" />
            </div>
            <span className="hidden text-sm font-semibold text-white lg:inline">
              {pageTitleMap[activeTab] || t.appTitle}
            </span>
          </div>

          {/* Center: Mandatory Disclaimer */}
          <div
            role="status"
            className="flex min-w-0 max-w-full items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-medium text-amber-200 sm:text-[11px]"
          >
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span className="truncate">{t.disclaimer}</span>
          </div>

          {/* Right: Profile, Language (EN/HI), Theme, Credits */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              title="Patient Profile & Settings"
              className="flex min-h-[34px] items-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-white/10"
            >
              <User className="h-3.5 w-3.5 text-[#1E88FF]" />
              <span className="hidden sm:inline capitalize">
                {profile.sex} • {profile.age}y • {profile.heightCm}cm • {profile.weightKg}kg
              </span>
            </button>

            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
              title="Switch English / Hindi"
              className="flex min-h-[34px] items-center gap-1 rounded-xl border border-white/12 bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              <Languages className="h-3.5 w-3.5 text-[#1E88FF]" />
              <span>{language === 'en' ? 'EN' : 'हिं'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title="Toggle Dark / Light theme"
              aria-label="Toggle theme"
              className="flex min-h-[34px] items-center justify-center rounded-xl border border-white/12 bg-white/5 px-2 py-1 text-slate-200 hover:bg-white/10"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-amber-300" /> : <Moon className="h-3.5 w-3.5 text-[#1E88FF]" />}
            </button>

            <button
              type="button"
              onClick={() => setCreditsOpen(true)}
              title="3D Asset Credits & Licenses"
              aria-label="Credits"
              className="flex min-h-[34px] items-center justify-center rounded-xl border border-white/12 bg-white/5 px-2 py-1 text-slate-200 hover:bg-white/10"
            >
              <Info className="h-3.5 w-3.5 text-[#1E88FF]" />
            </button>
          </div>
        </div>
      </header>
      <CreditsModal open={creditsOpen} onClose={() => setCreditsOpen(false)} />
    </>
  );
}
