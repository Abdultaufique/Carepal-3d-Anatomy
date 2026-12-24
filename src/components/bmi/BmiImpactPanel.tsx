import {
  Bone,
  Flame,
  Heart,
  Info,
  Pause,
  Play,
  RotateCcw,
  Thermometer,
  Wind,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useCameraStore } from '../../stores/useCameraStore';
import {
  BMI_I18N,
  BMI_IMPACT_DATA,
  buildBmiCategoryVisuals,
  classifyBmiBand,
  type BmiCategory,
  type BmiCategoryId,
} from '../../utils/bmiImpact';
import type { EvaluatedMeshOverride } from '../../utils/treatmentEngine';

const ICONS: Record<BmiCategory['icon'], React.ComponentType<{ className?: string }>> = {
  heart: Heart,
  flame: Flame,
  wind: Wind,
  bone: Bone,
  thermometer: Thermometer,
};

export interface BmiImpactPanelProps {
  heightCm: number;
  weightKg: number;
  ageYears?: number;
  sex?: 'male' | 'female' | 'child';
  onClipStateChange?: (state: {
    previewBmi: number | null;
    previewWeightKg: number | null;
    meshOverrides: Record<string, EvaluatedMeshOverride>;
    nurseMode?: 'internal' | 'muscles' | 'skeleton';
    clipPlaying: boolean;
    clipProgress: number;
    overlayLabel: string;
    activeCategoryTitle: string;
  }) => void;
}

export function BmiImpactPanel({
  heightCm,
  weightKg,
  ageYears = 24,
  sex = 'male',
  onClipStateChange,
}: BmiImpactPanelProps) {
  const safeH = Math.max(100, Math.min(220, heightCm || 170));
  const realBmi = useMemo(() => {
    const hm = safeH / 100;
    return Number((Math.max(20, weightKg || 70) / (hm * hm)).toFixed(1));
  }, [safeH, weightKg]);

  const [bmiScrubOverride, setBmiScrubOverride] = useState<number | null>(null);
  const effectiveBmi = bmiScrubOverride ?? Math.max(15, Math.min(45, realBmi));

  const [asianCutoffs, setAsianCutoffs] = useState(false);
  const [pregnant, setPregnant] = useState(false);
  const [lang, setLang] = useState<'en' | 'hi'>('en');
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [showInfoSheet, setShowInfoSheet] = useState(false);
  const [readMoreCat, setReadMoreCat] = useState<BmiCategory | null>(null);
  const [illnessDehydration, setIllnessDehydration] = useState(false);
  const [sideView, setSideView] = useState(false);

  const [activeCategoryId, setActiveCategoryId] = useState<BmiCategoryId>('heart_vessels');
  const [clipPlaying, setClipPlaying] = useState(false);
  const [clipProgress, setClipProgress] = useState(0);

  const { flyTo, resetView } = useCameraStore();

  const classification = useMemo(
    () =>
      classifyBmiBand(effectiveBmi, {
        asianCutoffs,
        ageYears,
        pregnant: sex === 'female' ? pregnant : false,
      }),
    [effectiveBmi, asianCutoffs, ageYears, pregnant, sex]
  );

  const activeCategory = useMemo(
    () =>
      BMI_IMPACT_DATA.categories.find((c) => c.id === activeCategoryId) ??
      BMI_IMPACT_DATA.categories[0],
    [activeCategoryId]
  );

  const activeBandId = classification.band?.id ?? 'normal';
  const clipVisual = useMemo(
    () =>
      buildBmiCategoryVisuals(activeCategory, activeBandId, clipProgress, {
        illnessDehydration,
        sideView,
      }),
    [activeCategory, activeBandId, clipProgress, illnessDehydration, sideView]
  );

  const previewWeightKg = useMemo(() => {
    if (bmiScrubOverride === null) return null;
    const hm = safeH / 100;
    return Number((bmiScrubOverride * hm * hm).toFixed(1));
  }, [bmiScrubOverride, safeH]);

  useEffect(() => {
    if (!clipPlaying || reducedMotion) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setClipProgress((prev) => {
        const next = prev + dt / 5.0;
        if (next >= 1) {
          setClipPlaying(false);
          return 1;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [clipPlaying, reducedMotion]);

  useEffect(() => {
    if (!onClipStateChange) return;
    onClipStateChange({
      previewBmi: bmiScrubOverride,
      previewWeightKg,
      meshOverrides: clipPlaying || clipProgress > 0 ? clipVisual.meshOverrides : {},
      nurseMode: clipPlaying || clipProgress > 0 ? clipVisual.nurseMode : undefined,
      clipPlaying,
      clipProgress,
      overlayLabel: clipVisual.overlayLabel,
      activeCategoryTitle: activeCategory.title,
    });
  }, [
    onClipStateChange,
    bmiScrubOverride,
    previewWeightKg,
    clipVisual,
    clipPlaying,
    clipProgress,
    activeCategory.title,
  ]);

  const handleShowInBody = (cat: BmiCategory) => {
    setActiveCategoryId(cat.id);
    const vis = buildBmiCategoryVisuals(cat, activeBandId, reducedMotion ? 1 : 0, {
      illnessDehydration,
      sideView,
    });
    flyTo(vis.cameraPos, vis.cameraTarget);
    if (reducedMotion) {
      setClipProgress(1);
      setClipPlaying(false);
    } else {
      setClipProgress(0);
      setClipPlaying(true);
    }
  };

  const activeI18n = BMI_I18N[activeCategory.id];

  return (
    <div className="space-y-3 text-slate-100">
      {/* BMI Scrubber + Preview Chip + Toggles */}
      <div className="space-y-2.5 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {bmiScrubOverride !== null ? (
              <>
                <span className="rounded-full bg-[#1E88FF]/20 px-2.5 py-0.5 font-bold text-sky-200">
                  Preview: {bmiScrubOverride.toFixed(1)}
                </span>
                <button
                  type="button"
                  onClick={() => setBmiScrubOverride(null)}
                  className="text-[11px] font-semibold text-sky-300 underline"
                >
                  Reset to my BMI ({realBmi})
                </button>
              </>
            ) : (
              <span className="text-xs font-semibold text-slate-200">
                BMI Scrubber (my BMI: {realBmi})
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
              className="min-h-[34px] rounded-lg border border-white/15 bg-white/10 px-2.5 text-[11px] font-semibold text-white"
            >
              {lang === 'en' ? 'हिंदी' : 'EN'}
            </button>
            <button
              type="button"
              aria-label="BMI info, sources, and reduced motion"
              onClick={() => setShowInfoSheet(true)}
              className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg border border-white/15 bg-white/10 text-slate-200 hover:bg-white/20"
            >
              <Info className="h-4 w-4" />
            </button>
          </div>
        </div>

        <input
          type="range"
          aria-label="BMI scrubber"
          min={15}
          max={45}
          step={0.5}
          value={effectiveBmi}
          onChange={(e) => setBmiScrubOverride(Number(e.target.value))}
          className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-[#1E88FF]"
        />

        {/* Single-row toggles: Asian cut-offs + Pregnancy (female only) */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <label className="flex cursor-pointer items-center gap-1.5 text-slate-300">
            <input
              type="checkbox"
              checked={asianCutoffs}
              onChange={(e) => setAsianCutoffs(e.target.checked)}
              className="h-4 w-4 accent-[#1E88FF]"
            />
            Asian cut-offs
          </label>
          {sex === 'female' && (
            <label className="flex cursor-pointer items-center gap-1.5 text-slate-300">
              <input
                type="checkbox"
                checked={pregnant}
                onChange={(e) => setPregnant(e.target.checked)}
                className="h-4 w-4 accent-[#1E88FF]"
              />
              Pregnancy
            </label>
          )}
        </div>

        {classification.adultOnlyGated ? (
          <div className="rounded-xl bg-slate-800/80 px-3 py-1.5 text-center text-xs font-semibold text-slate-200">
            {classification.gateMessage}
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-1 text-center text-[10px]">
            {classification.bands.map((b) => (
              <div
                key={b.id}
                className="rounded-lg border px-1 py-1"
                style={{
                  borderColor: classification.band?.id === b.id ? b.color : 'rgba(255,255,255,0.1)',
                  backgroundColor: classification.band?.id === b.id ? `${b.color}22` : 'transparent',
                }}
              >
                <div className="truncate font-bold" style={{ color: b.color }}>{b.label}</div>
                <div className="text-slate-400">{b.range}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Horizontal snap-scroll carousel on mobile, grid on md+ */}
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-2 md:overflow-visible">
        {BMI_IMPACT_DATA.categories.map((cat) => {
          const Icon = ICONS[cat.icon];
          const isSelected = cat.id === activeCategoryId;
          const hi = BMI_I18N[cat.id];
          const bodyText =
            activeBandId === 'underweight'
              ? lang === 'hi' ? hi.lowHi : cat.low
              : activeBandId === 'overweight' || activeBandId === 'obese'
                ? lang === 'hi' ? hi.highHi : cat.high
                : lang === 'hi'
                  ? `सामान्य सीमा में संतुलित: ${hi.highHi}`
                  : `Typical range — contrast: ${cat.high}`;

          return (
            <div
              key={cat.id}
              className={`flex w-[82%] shrink-0 snap-center flex-col justify-between rounded-2xl border p-3.5 md:w-auto ${
                isSelected
                  ? 'border-[#1E88FF] bg-[#1E88FF]/10'
                  : 'border-white/10 bg-white/[0.03]'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 shrink-0 text-sky-400" />
                  <span className="text-sm font-bold text-white">
                    {lang === 'hi' ? hi.titleHi : cat.title}
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-3 text-sm leading-snug text-slate-300">
                  {bodyText}
                </p>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleShowInBody(cat)}
                  className="flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#1E88FF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500"
                >
                  <Play className="h-3.5 w-3.5 shrink-0" />
                  {lang === 'hi' ? '3D में देखें' : 'Show in 3D'}
                </button>
                <button
                  type="button"
                  onClick={() => setReadMoreCat(cat)}
                  className="min-h-[44px] whitespace-nowrap px-2 text-xs font-semibold text-sky-300 hover:underline"
                >
                  Read more
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Clip Controls + "What this means" strip */}
      <div className="space-y-2 rounded-2xl border border-white/15 bg-slate-950/70 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-white">
            {lang === 'hi' ? activeI18n.titleHi : activeCategory.title}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {activeCategory.id === 'heart_vessels' && (
              <label className="flex cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-slate-200">
                <input
                  type="checkbox"
                  checked={illnessDehydration}
                  onChange={(e) => setIllnessDehydration(e.target.checked)}
                  className="accent-sky-400"
                />
                Illness / dehydration
              </label>
            )}
            {activeCategory.id === 'lungs_digestion' && (
              <button
                type="button"
                onClick={() => {
                  const next = !sideView;
                  setSideView(next);
                  const vis = buildBmiCategoryVisuals(activeCategory, activeBandId, clipProgress, {
                    illnessDehydration,
                    sideView: next,
                  });
                  flyTo(vis.cameraPos, vis.cameraTarget);
                }}
                className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-200"
              >
                {sideView ? 'Front View' : 'Side View'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setClipPlaying((p) => !p)}
              className="flex min-h-[34px] items-center gap-1 rounded-lg bg-[#1E88FF] px-2.5 text-xs font-semibold text-white"
            >
              {clipPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {clipPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={() => {
                setClipProgress(0);
                setClipPlaying(false);
                resetView();
              }}
              className="flex min-h-[34px] items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 text-xs text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>

        <input
          type="range"
          aria-label="Clip scrub"
          min={0}
          max={1}
          step={0.02}
          value={clipProgress}
          onChange={(e) => {
            setClipPlaying(false);
            setClipProgress(Number(e.target.value));
          }}
          className="h-2 w-full cursor-pointer accent-[#1E88FF]"
        />

        <div className="space-y-1.5 rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-xs">
          <div className="font-semibold text-white">
            What this means:{' '}
            <span className="font-normal text-slate-300">
              {lang === 'hi' ? activeI18n.whatThisMeansHi : activeI18n.whatThisMeansEn}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(lang === 'hi' ? activeI18n.associatedWithHi : activeI18n.associatedWithEn).map((chip) => (
              <span
                key={chip}
                className="rounded-full border border-sky-400/30 bg-sky-500/10 px-2 py-0.5 text-[11px] text-sky-200"
              >
                {chip}
              </span>
            ))}
            <span className="ml-auto text-[11px] font-semibold text-emerald-300">
              {lang === 'hi' ? 'डॉक्टर या आहार विशेषज्ञ से बात करें' : 'Talk to a doctor or dietitian'}
            </span>
          </div>
        </div>
      </div>

      {/* "Read more" Modal */}
      {readMoreCat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md space-y-3 rounded-2xl border border-white/15 bg-[#081124] p-4 text-sm text-slate-200 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-white">{readMoreCat.title}</h4>
              <button
                type="button"
                onClick={() => setReadMoreCat(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <div className="text-xs font-bold text-amber-300">Higher / High BMI</div>
              <p className="mt-0.5 text-slate-300">{readMoreCat.high}</p>
            </div>
            <div>
              <div className="text-xs font-bold text-sky-300">Low BMI</div>
              <p className="mt-0.5 text-slate-300">{readMoreCat.low}</p>
            </div>
            <div className="rounded-xl bg-white/[0.04] p-2.5 text-xs text-slate-400">
              {BMI_IMPACT_DATA.disclaimer}
            </div>
          </div>
        </div>
      )}

      {/* "i" Info Sheet (Sources, Disclaimer, Reduced Motion) */}
      {showInfoSheet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md space-y-3 rounded-2xl border border-white/15 bg-[#081124] p-4 text-sm text-slate-200 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-white">BMI Information &amp; Sources</h4>
              <button
                type="button"
                onClick={() => setShowInfoSheet(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">{BMI_IMPACT_DATA.disclaimer}</p>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-xs">
              <span>Reduced motion (static preview)</span>
              <input
                type="checkbox"
                checked={reducedMotion}
                onChange={(e) => setReducedMotion(e.target.checked)}
                className="h-4 w-4 accent-[#1E88FF]"
              />
            </label>
            <div className="space-y-1 text-xs">
              <div className="font-bold text-white">Sources to verify</div>
              <ul className="list-disc space-y-0.5 pl-4 text-slate-300">
                {BMI_IMPACT_DATA.sources_to_verify.map((s) => (
                  <li key={s.name}>
                    <strong>{s.name}</strong> — {s.note}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
