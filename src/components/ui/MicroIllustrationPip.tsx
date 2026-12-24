import { Microscope } from 'lucide-react';
import type { MicroIllustrationId } from '../../types/treatment';

const MICRO_META: Record<
  MicroIllustrationId,
  { title: string; subtitle: string; accent: string }
> = {
  alveolus: {
    title: 'Alveolus Gas Exchange',
    subtitle: 'Airway widens → O₂ diffuses into capillary RBCs',
    accent: '#38bdf8',
  },
  nephron: {
    title: 'Nephron & Renal Pelvis',
    subtitle: 'Hydration boosts filtrate flow down collecting ducts',
    accent: '#22d3ee',
  },
  synapse: {
    title: 'Neuronal Synapse',
    subtitle: 'Prostaglandin / pain-signal transmission calms',
    accent: '#a78bfa',
  },
  receptor: {
    title: 'Drug–Receptor Binding',
    subtitle: 'Active molecules bind target receptors to block inflammation',
    accent: '#34d399',
  },
  villi: {
    title: 'Intestinal Villi Absorption',
    subtitle: 'Dissolved molecules cross villi into portal capillaries',
    accent: '#fbbf24',
  },
  erythrocyte: {
    title: 'Vascular Flow & RBCs',
    subtitle: 'Arterial wall relaxes; red blood cells flow smoothly',
    accent: '#f43f5e',
  },
  plaque: {
    title: 'Arterial Lipid Plaque',
    subtitle: 'LDL cholesterol synthesis drops; plaque cap stabilizes',
    accent: '#f59e0b',
  },
};

export function MicroIllustrationPip({
  id,
}: {
  id: MicroIllustrationId | null;
}) {
  if (!id) return null;
  const info = MICRO_META[id];

  return (
    <div className="pointer-events-none w-52 rounded-2xl border border-white/15 bg-[#070d19]/90 p-2.5 text-slate-100 shadow-xl backdrop-blur-md">
      <div className="flex items-center justify-between gap-1.5">
        <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-sky-300">
          <Microscope className="h-3 w-3" />
          Cell Level
        </span>
        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] text-slate-300">
          Illustration
        </span>
      </div>

      {/* Clean stylized micro SVG */}
      <svg
        viewBox="0 0 160 64"
        className="mt-1.5 h-14 w-full rounded-xl bg-black/30 p-1"
        aria-hidden="true"
      >
        {id === 'villi' && (
          <g fill="none" stroke={info.accent} strokeWidth="2">
            <path d="M10 54 Q25 14 40 54 Q55 14 70 54 Q85 14 100 54 Q115 14 130 54" />
            <circle cx="40" cy="22" r="3" fill="#38bdf8" stroke="none" />
            <circle cx="70" cy="18" r="3" fill="#38bdf8" stroke="none" />
            <circle cx="100" cy="24" r="3" fill="#38bdf8" stroke="none" />
          </g>
        )}
        {id === 'alveolus' && (
          <g fill="none" stroke={info.accent} strokeWidth="2">
            <circle cx="52" cy="32" r="18" />
            <circle cx="96" cy="32" r="18" />
            <path d="M14 32 H34" />
            <circle cx="52" cy="32" r="4" fill="#22c55e" stroke="none" />
            <circle cx="96" cy="32" r="4" fill="#22c55e" stroke="none" />
          </g>
        )}
        {(id === 'synapse' || id === 'receptor') && (
          <g fill="none" stroke={info.accent} strokeWidth="2">
            <path d="M20 32 H62 C68 20 68 44 62 32" />
            <path d="M140 32 H98 C92 20 92 44 98 32" />
            <circle cx="76" cy="24" r="3" fill="#38bdf8" stroke="none" />
            <circle cx="82" cy="32" r="3" fill="#38bdf8" stroke="none" />
            <circle cx="76" cy="40" r="3" fill="#38bdf8" stroke="none" />
          </g>
        )}
        {(id === 'nephron' || id === 'erythrocyte' || id === 'plaque') && (
          <g fill="none" stroke={info.accent} strokeWidth="2.5">
            <path d="M14 22 C45 18 115 18 146 22" />
            <path d="M14 44 C45 48 115 48 146 44" />
            <ellipse cx="52" cy="33" rx="7" ry="4" fill="#ef4444" stroke="none" />
            <ellipse cx="92" cy="33" rx="7" ry="4" fill="#ef4444" stroke="none" />
            <circle cx="122" cy="33" r="3.5" fill="#38bdf8" stroke="none" />
          </g>
        )}
      </svg>

      <div className="mt-1.5 text-[11px] font-bold text-white">{info.title}</div>
      <div className="text-[10px] leading-snug text-slate-300">{info.subtitle}</div>
    </div>
  );
}
