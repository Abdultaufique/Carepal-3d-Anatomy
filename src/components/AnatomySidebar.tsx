import { ChevronLeft, ChevronRight, Eye, EyeOff, Focus, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { AnatomicalReferenceSelector } from './ui/AnatomicalReferenceSelector';
import { getAnatomyModelSpec } from '../data/anatomyModelRegistry';
import { useAppStore } from '../stores/useAppStore';
import { useCameraStore } from '../stores/useCameraStore';
import {
  FEATURED_Z_ORGANS,
  useExplorerStore,
  Z_SYSTEMS,
} from '../stores/useExplorerStore';

interface AnatomySidebarProps {
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
}

export function AnatomySidebar({
  collapsed: controlledCollapsed,
  onCollapsedChange,
}: AnatomySidebarProps = {}) {
  const [localCollapsed, setLocalCollapsed] = useState(false);
  const collapsed = controlledCollapsed ?? localCollapsed;
  const setCollapsed = (next: boolean) => {
    setLocalCollapsed(next);
    onCollapsedChange?.(next);
  };
  const { profile, assessments, activeAssessmentId } = useAppStore();
  const activeAssessment = assessments.find((a) => a.id === activeAssessmentId);
  const effectiveSex = activeAssessment?.sex ?? profile.sex;
  const {
    activeLayerPreset,
    setLayerPreset,
    systemsVisible,
    skinOpacity,
    xrayAmount,
    isolateOrgan,
    selectedOrganMesh,
    toggleSystem,
    setSystemVisible,
    setSkinOpacity,
    setXrayAmount,
    setIsolateOrgan,
    selectOrganMesh,
    resetExplorer,
  } = useExplorerStore();

  const { flyToRegion, resetView } = useCameraStore();

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        aria-label="Expand Anatomy Explorer"
        className="flex items-center gap-1.5 rounded-2xl border border-white/15 bg-[#081124]/92 px-3 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-md hover:border-[#1E88FF]"
      >
        <span>Layers &amp; Organs</span>
        <ChevronRight className="h-4 w-4 text-[#1E88FF]" />
      </button>
    );
  }

  return (
    <aside className="flex max-h-[540px] w-full flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#081124]/90 text-slate-100 shadow-xl backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-2.5">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
          Z-Anatomy Layers
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              resetExplorer();
              resetView();
            }}
            className="flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[10px] font-semibold text-slate-200 hover:bg-[#1E88FF] hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Collapse Anatomy Explorer"
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-3">
        {/* 4-WAY VIEW MODE SWITCH */}
        <div className="space-y-1.5">
          <div className="grid grid-cols-4 gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
            {([
              { id: 'external', label: 'External' },
              { id: 'muscles', label: 'Muscles' },
              { id: 'internal_organs', label: 'Internal' },
              { id: 'skeleton', label: 'Skeleton' },
            ] as const).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setLayerPreset(m.id)}
                className={`rounded-lg py-1.5 text-[10px] font-semibold transition ${
                  activeLayerPreset === m.id
                    ? 'bg-[#1E88FF] text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2 px-1 pt-0.5">
            <AnatomicalReferenceSelector compact />
            <span className="text-[10px] text-slate-400">
              {getAnatomyModelSpec(effectiveSex).completeness === 'available'
                ? effectiveSex === 'female'
                  ? 'Female (CC BY 4.0)'
                  : 'Male (CC BY-SA 4.0)'
                : 'Assets Missing'}
            </span>
          </div>
        </div>

        {/* SYSTEM LAYERS (lazy-loaded per GLB) */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Anatomical Systems (Lazy-Load)
          </div>
          {Z_SYSTEMS.filter((sys) => !(sys.id === 'repro_male' && effectiveSex === 'female')).map((sys) => {
            const on = systemsVisible[sys.id];
            return (
              <div
                key={sys.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: sys.color }}
                  />
                  <span className="text-xs font-medium text-slate-100">{sys.label}</span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSystem(sys.id)}
                  aria-pressed={on}
                  className={`flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-semibold ${
                    on
                      ? 'bg-[#1E88FF]/25 text-sky-200 border border-[#1E88FF]/40'
                      : 'bg-white/5 text-slate-400'
                  }`}
                >
                  {on ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  {on ? 'ON' : 'OFF'}
                </button>
              </div>
            );
          })}

          {profile.sex === 'female' && (
            <div className="space-y-1.5 rounded-2xl border border-pink-400/25 bg-pink-500/10 p-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-pink-200">
                Female Reproductive System
              </div>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ['uterus', 'Uterus'],
                    ['ovary_l', 'L. Ovary'],
                    ['ovary_r', 'R. Ovary'],
                    ['fallopian_tubes', 'Fallopian Tubes'],
                    ['vagina', 'Vagina'],
                    ['bladder', 'Bladder'],
                  ] as const
                ).map(([mesh, lbl]) => (
                  <button
                    key={mesh}
                    type="button"
                    onClick={() => {
                      setSystemVisible('organs', true);
                      selectOrganMesh(mesh, 'organs');
                    }}
                    className="rounded-lg border border-pink-400/30 bg-pink-500/15 px-2 py-1 text-[10px] font-semibold text-pink-100 hover:bg-pink-500/30"
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* SKIN & X-RAY SLIDERS */}
        <div className="space-y-2.5 rounded-2xl border border-white/10 bg-white/5 p-3">
          <div>
            <div className="flex justify-between text-[11px] text-slate-300">
              <span>Skin Shell Opacity</span>
              <span>{Math.round(skinOpacity * 100)}%</span>
            </div>
            <input
              type="range"
              aria-label="Skin shell opacity"
              min={0}
              max={0.25}
              step={0.01}
              value={Math.min(0.25, skinOpacity)}
              onChange={(e) => setSkinOpacity(Number(e.target.value))}
              className="mt-1 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-[#1E88FF]"
            />
          </div>

          <div>
            <div className="flex justify-between text-[11px] text-slate-300">
              <span>X-Ray Transparency</span>
              <span>{Math.round(xrayAmount * 100)}%</span>
            </div>
            <input
              type="range"
              aria-label="X-ray slider"
              min={0}
              max={1}
              step={0.05}
              value={xrayAmount}
              onChange={(e) => setXrayAmount(Number(e.target.value))}
              className="mt-1 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-sky-400"
            />
          </div>
        </div>

        {/* KEY ORGANS LIST (Click -> Info Drawer + Focus) */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Key Organs
            </span>
            {isolateOrgan && (
              <button
                type="button"
                onClick={() => setIsolateOrgan(null)}
                className="text-[10px] font-semibold text-[#60B5FF] hover:underline"
              >
                Show All
              </button>
            )}
          </div>

          {FEATURED_Z_ORGANS.map((org) => {
            const active = selectedOrganMesh === org.meshName;
            const isolated = isolateOrgan === org.meshName;
            return (
              <div
                key={org.meshName}
                className={`flex items-center justify-between rounded-xl px-2.5 py-1.5 transition ${
                  active ? 'bg-[#1E88FF]/20 text-white' : 'hover:bg-white/5 text-slate-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    selectOrganMesh(org.meshName, org.system);
                    if (/Cochlea/i.test(org.meshName)) flyToRegion('head');
                    else if (/lung|ventricle/i.test(org.meshName)) flyToRegion('chest');
                    else if (/bladder|Urethra/i.test(org.meshName)) flyToRegion('pelvis');
                    else flyToRegion('abdomen');
                  }}
                  className="flex-1 truncate text-left text-xs font-medium"
                >
                  {org.label}
                </button>
                <button
                  type="button"
                  onClick={() => setIsolateOrgan(isolated ? null : org.meshName)}
                  title="Isolate organ"
                  aria-label={`Isolate ${org.label}`}
                  className={`ml-1 rounded-lg p-1 ${
                    isolated ? 'bg-[#1E88FF] text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Focus className="h-3 w-3" />
                </button>
              </div>
            );
          })}

          {profile.sex === 'female' && (
            <div className="space-y-1.5 rounded-2xl border border-pink-400/25 bg-pink-500/10 p-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-pink-200">
                Female Reproductive System
              </div>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ['uterus', 'Uterus'],
                    ['ovary_l', 'L. Ovary'],
                    ['ovary_r', 'R. Ovary'],
                    ['fallopian_tubes', 'Fallopian Tubes'],
                    ['vagina', 'Vagina'],
                    ['bladder', 'Bladder'],
                  ] as const
                ).map(([mesh, lbl]) => (
                  <button
                    key={mesh}
                    type="button"
                    onClick={() => {
                      setSystemVisible('organs', true);
                      selectOrganMesh(mesh, 'organs');
                    }}
                    className="rounded-lg border border-pink-400/30 bg-pink-500/15 px-2 py-1 text-[10px] font-semibold text-pink-100 hover:bg-pink-500/30"
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
