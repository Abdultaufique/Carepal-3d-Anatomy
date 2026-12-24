import { Eye, Languages, Moon, Sun, Type, User } from 'lucide-react';
import { useAppStore } from '../stores/useAppStore';
import type { PatientSex } from '../types';

export function SettingsPage() {
  const {
    profile,
    updateProfile,
    setProfileSex,
    language,
    setLanguage,
    theme,
    toggleTheme,
    fontScale,
    toggleFontScale,
    reducedMotion,
    toggleReducedMotion,
  } = useAppStore();

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-3 pb-24 pt-4 sm:px-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
          Patient Profile &amp; Preferences
        </h1>
        <p className="text-xs text-slate-400">
          Personalizes the 3D anatomical view, safety cautions, and accessibility preferences
        </p>
      </div>

      {/* Patient Profile */}
      <div className="glass-card space-y-4 rounded-3xl p-5">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <User className="h-4 w-4 text-[#1E88FF]" />
          <span>Patient Profile</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <label className="block text-xs">
            <span className="text-slate-400">Sex / Model Variant</span>
            <select
              value={profile.sex}
              onChange={(e) => setProfileSex(e.target.value as PatientSex)}
              className="mt-1 w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white outline-none focus:border-[#1E88FF]"
            >
              <option value="male">Male (Adult)</option>
              <option value="female">Female (Adult)</option>
              <option value="child">Child (Pediatric)</option>
            </select>
          </label>

          <label className="block text-xs">
            <span className="text-slate-400">Age (years)</span>
            <input
              type="number"
              min={1}
              max={110}
              value={profile.age}
              onChange={(e) => updateProfile({ age: Number(e.target.value) || 30 })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white outline-none focus:border-[#1E88FF]"
            />
          </label>

          <label className="block text-xs">
            <span className="text-slate-400">Height (cm)</span>
            <input
              type="number"
              min={80}
              max={220}
              value={profile.heightCm}
              onChange={(e) => updateProfile({ heightCm: Number(e.target.value) || 170 })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white outline-none focus:border-[#1E88FF]"
            />
          </label>

          <label className="block text-xs">
            <span className="text-slate-400">Weight (kg)</span>
            <input
              type="number"
              min={10}
              max={250}
              value={profile.weightKg}
              onChange={(e) => updateProfile({ weightKg: Number(e.target.value) || 70 })}
              className="mt-1 w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white outline-none focus:border-[#1E88FF]"
            />
          </label>
        </div>

        <p className="text-[11px] text-slate-400">
          Age, height, and weight synchronize globally across all CarePal pages as profile metadata.
          Reference anatomical geometry remains fixed at 1.70 m without arbitrary organ stretching.
        </p>

        {profile.sex === 'female' && (
          <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-3 text-xs text-amber-200">
            <strong className="font-semibold">Partial Anatomical Coverage:</strong> Genuine female
            pelvic/reproductive GLBs (e.g., HuBMAP CCF Female Reference) are not bundled in this
            offline workspace. Male-only reproductive structures are hidden and reference anatomy
            is never geometrically stretched; shared systemic organs are shown.
          </div>
        )}
      </div>

      {/* Accessibility & Language */}
      <div className="glass-card grid grid-cols-1 gap-3 rounded-3xl p-5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
          className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-3.5 text-left hover:bg-white/10"
        >
          <div className="flex items-center gap-2.5">
            <Languages className="h-4 w-4 text-[#1E88FF]" />
            <div>
              <div className="text-xs font-bold text-white">Language / भाषा</div>
              <div className="text-[11px] text-slate-400">
                {language === 'en' ? 'English' : 'हिन्दी (Hindi)'}
              </div>
            </div>
          </div>
          <span className="rounded-lg bg-[#1E88FF]/20 px-2.5 py-1 text-xs font-semibold text-sky-300">
            {language.toUpperCase()}
          </span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-3.5 text-left hover:bg-white/10"
        >
          <div className="flex items-center gap-2.5">
            {theme === 'dark' ? (
              <Moon className="h-4 w-4 text-[#1E88FF]" />
            ) : (
              <Sun className="h-4 w-4 text-amber-400" />
            )}
            <div>
              <div className="text-xs font-bold text-white">Appearance</div>
              <div className="text-[11px] text-slate-400 capitalize">{theme} mode</div>
            </div>
          </div>
          <span className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-slate-200 capitalize">
            {theme}
          </span>
        </button>

        <button
          type="button"
          onClick={toggleFontScale}
          className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-3.5 text-left hover:bg-white/10"
        >
          <div className="flex items-center gap-2.5">
            <Type className="h-4 w-4 text-[#1E88FF]" />
            <div>
              <div className="text-xs font-bold text-white">Elder-Friendly Text</div>
              <div className="text-[11px] text-slate-400 capitalize">{fontScale} size</div>
            </div>
          </div>
          <span className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-slate-200 capitalize">
            {fontScale}
          </span>
        </button>

        <button
          type="button"
          onClick={toggleReducedMotion}
          className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-3.5 text-left hover:bg-white/10"
        >
          <div className="flex items-center gap-2.5">
            <Eye className="h-4 w-4 text-[#1E88FF]" />
            <div>
              <div className="text-xs font-bold text-white">Reduced Motion</div>
              <div className="text-[11px] text-slate-400">
                {reducedMotion ? 'Enabled' : 'Disabled'}
              </div>
            </div>
          </div>
          <span className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-slate-200">
            {reducedMotion ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>
    </div>
  );
}
