import {
  ArrowLeft,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  Save,
  SplitSquareHorizontal,
} from 'lucide-react';
import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { useBodyMorph } from '../../hooks/useBodyMorph';
import { useFullscreen } from '../../hooks/useFullscreen';
import { useWebGLSupport } from '../../hooks/useWebGLSupport';
import { ModelErrorBoundary, WebGLUnavailableCard } from '../../scenes/WebGLFallback';
import { useAppStore } from '../../stores/useAppStore';
import { useCameraStore } from '../../stores/useCameraStore';
import type { EvaluatedMeshOverride } from '../../utils/treatmentEngine';
import { BmiImpactPanel } from './BmiImpactPanel';

const AnatomyCanvas = lazy(() =>
  import('../../scene/AnatomyCanvas').then((m) => ({ default: m.AnatomyCanvas }))
);
const ZAnatomyBody = lazy(() =>
  import('../../scene/ZAnatomyBody').then((m) => ({ default: m.ZAnatomyBody }))
);

interface BodyMeasurementsDashboardProps {
  onBack: () => void;
}

export function BodyMeasurementsDashboard({ onBack }: BodyMeasurementsDashboardProps) {
  const {
    profile,
    updateProfile,
    vitals,
    updateVital,
    assessments,
    activeAssessmentId,
    draftPatientPreview,
    setDraftPatientPreview,
  } = useAppStore();
  const { flyTo, setPreset, resetView } = useCameraStore();
  const stageRef = useRef<HTMLDivElement>(null);
  const { isFullscreen, isCssFallback, toggleFullscreen } = useFullscreen(stageRef);
  const webglSupported = useWebGLSupport();

  const activeAssessment = useMemo(
    () => assessments.find((a) => a.id === activeAssessmentId) ?? null,
    [assessments, activeAssessmentId]
  );

  const activeName = draftPatientPreview?.patientName || activeAssessment?.patientName || '';
  const activeAge = draftPatientPreview?.age ?? activeAssessment?.age ?? profile.age;
  const activeSex =
    (draftPatientPreview?.sex ?? activeAssessment?.sex ?? profile.sex) === 'female'
      ? 'female'
      : 'male';
  const activeHeightCm =
    draftPatientPreview?.heightCm ?? activeAssessment?.heightCm ?? profile.heightCm ?? 170;
  const activeWeightKg =
    draftPatientPreview?.weightKg ?? activeAssessment?.weightKg ?? profile.weightKg ?? 70;
  const activeWaistCm =
    draftPatientPreview !== null
      ? draftPatientPreview.waistCm
      : activeAssessment?.vitals.waistCm ?? null;
  const activeHipCm =
    draftPatientPreview !== null
      ? draftPatientPreview.hipCm
      : activeAssessment?.vitals.hipCm ?? null;
  const activeChestCm =
    draftPatientPreview !== null
      ? draftPatientPreview.chestCm
      : activeAssessment?.vitals.chestCm ?? null;
  const lastUpdatedLabel = activeAssessment?.recordedAt
    ? new Date(activeAssessment.recordedAt).toLocaleString()
    : 'Unsaved live preview';

  // Draft stepper state (persisted on Save or live-synced from active patient)
  const sourceKey = `${activeHeightCm}-${activeWeightKg}`;
  const [draftOverride, setDraftOverride] = useState<{
    key: string;
    height?: number;
    weight?: number;
  }>({ key: sourceKey });

  const heightDraft =
    draftOverride.key === sourceKey && draftOverride.height !== undefined
      ? draftOverride.height
      : activeHeightCm || 170;
  const weightDraft =
    draftOverride.key === sourceKey && draftOverride.weight !== undefined
      ? draftOverride.weight
      : activeWeightKg || 70;

  const setHeightDraft = (updater: number | ((prev: number) => number)) => {
    setDraftOverride((prev) => {
      const current =
        prev.key === sourceKey && prev.height !== undefined
          ? prev.height
          : activeHeightCm || 170;
      const next = typeof updater === 'function' ? updater(current) : updater;
      return {
        key: sourceKey,
        height: next,
        weight: prev.key === sourceKey ? prev.weight : undefined,
      };
    });
  };

  const setWeightDraft = (updater: number | ((prev: number) => number)) => {
    setDraftOverride((prev) => {
      const current =
        prev.key === sourceKey && prev.weight !== undefined
          ? prev.weight
          : activeWeightKg || 70;
      const next = typeof updater === 'function' ? updater(current) : updater;
      return {
        key: sourceKey,
        height: prev.key === sourceKey ? prev.height : undefined,
        weight: next,
      };
    });
  };
  const [fatDraft, setFatDraft] = useState<string>(
    profile.bodyFatPct !== null && profile.bodyFatPct !== undefined
      ? String(profile.bodyFatPct)
      : ''
  );
  const [tempDraft, setTempDraft] = useState<number>(vitals.bodyTemp || 36.8);
  const [sugarDraft, setSugarDraft] = useState<number>(vitals.bloodSugar || 96);
  const [urineDraft, setUrineDraft] = useState<number>(vitals.urineOutput || 1500);
  const [savedToast, setSavedToast] = useState(false);

  const [activeSubTab, setActiveSubTab] = useState<'measure' | 'bmi' | 'goal'>('measure');
  const [viewMode, setViewMode] = useState<'external' | 'internal'>('external');

  // Goal weight & trend state
  const [startWeightKg] = useState<number>(weightDraft);
  const [goalWeightKg, setGoalWeightKg] = useState<number>(() =>
    Math.max(45, Math.round(weightDraft - 6))
  );
  const [showGoalWeight, setShowGoalWeight] = useState(false);
  const [trendRange, setTrendRange] = useState<'7d' | '30d'>('7d');
  const [trendPoints, setTrendPoints] = useState<Array<{ day: string; weight: number }>>(() => [
    { day: 'D-6', weight: Number((weightDraft + 1.2).toFixed(1)) },
    { day: 'D-5', weight: Number((weightDraft + 0.9).toFixed(1)) },
    { day: 'D-4', weight: Number((weightDraft + 0.7).toFixed(1)) },
    { day: 'D-3', weight: Number((weightDraft + 0.5).toFixed(1)) },
    { day: 'D-2', weight: Number((weightDraft + 0.3).toFixed(1)) },
    { day: 'D-1', weight: Number((weightDraft + 0.1).toFixed(1)) },
    { day: 'Today', weight: Number(weightDraft.toFixed(1)) },
  ]);
  const [editingPointIdx, setEditingPointIdx] = useState<number | null>(null);

  // Slim <-> High compare overlay
  const [compareMode, setCompareMode] = useState(false);
  const [compareSplitPct, setCompareSplitPct] = useState(50);

  // Clip state from BmiImpactPanel
  const [clipState, setClipState] = useState<{
    previewBmi: number | null;
    previewWeightKg: number | null;
    meshOverrides: Record<string, EvaluatedMeshOverride>;
    nurseMode?: 'internal' | 'muscles' | 'skeleton';
    clipPlaying: boolean;
    clipProgress: number;
    overlayLabel: string;
    activeCategoryTitle: string;
  } | null>(null);

  const parsedFat = fatDraft.trim() === '' ? null : Number(fatDraft);

  // Real morph (or goal / scrubber preview when active)
  const effectiveWeightForMorph = showGoalWeight
    ? goalWeightKg
    : (clipState?.previewWeightKg ?? weightDraft);

  const realMorph = useBodyMorph({
    heightCm: heightDraft,
    weightKg: weightDraft,
    sex: activeSex,
    ageYears: activeAge,
    waistCm: activeWaistCm,
    hipCm: activeHipCm,
    chestCm: activeChestCm,
    bodyFatPct: Number.isFinite(parsedFat) ? parsedFat : null,
  });

  const stageMorph = useBodyMorph({
    heightCm: heightDraft,
    weightKg: effectiveWeightForMorph,
    sex: activeSex,
    ageYears: activeAge,
    waistCm: activeWaistCm,
    hipCm: activeHipCm,
    chestCm: activeChestCm,
    bodyFatPct: showGoalWeight || clipState?.previewWeightKg ? null : (Number.isFinite(parsedFat) ? parsedFat : null),
  });

  const slimMorph = useBodyMorph({
    heightCm: heightDraft,
    weightKg: Number((18 * (heightDraft / 100) ** 2).toFixed(1)),
    sex: activeSex,
    ageYears: activeAge,
  });
  const highMorph = useBodyMorph({
    heightCm: heightDraft,
    weightKg: Number((35 * (heightDraft / 100) ** 2).toFixed(1)),
    sex: activeSex,
    ageYears: activeAge,
  });

  const goalBmi = useMemo(() => {
    const hm = Math.max(100, Math.min(220, heightDraft)) / 100;
    return Number((goalWeightKg / (hm * hm)).toFixed(1));
  }, [goalWeightKg, heightDraft]);

  // Validation errors (inline, non-blocking)
  const errors = useMemo(() => {
    const e: Record<string, string> = {};
    if (!Number.isFinite(heightDraft) || heightDraft < 100 || heightDraft > 220) {
      e.height = '100–220 cm';
    }
    if (!Number.isFinite(weightDraft) || weightDraft < 20 || weightDraft > 250) {
      e.weight = '20–250 kg';
    }
    if (!Number.isFinite(tempDraft) || tempDraft < 30 || tempDraft > 43) {
      e.temp = '30–43 °C';
    }
    if (!Number.isFinite(sugarDraft) || sugarDraft < 20 || sugarDraft > 600) {
      e.sugar = '20–600 mg/dL';
    }
    if (!Number.isFinite(goalWeightKg) || goalWeightKg < 20 || goalWeightKg > 250) {
      e.goal = '20–250 kg';
    }
    return e;
  }, [heightDraft, weightDraft, tempDraft, sugarDraft, goalWeightKg]);

  const handleSave = () => {
    const clampedH = Math.max(100, Math.min(220, heightDraft));
    const clampedW = Math.max(20, Math.min(250, weightDraft));
    updateProfile({
      heightCm: clampedH,
      weightKg: clampedW,
      bodyFatPct: parsedFat !== null && Number.isFinite(parsedFat) ? parsedFat : null,
    });
    if (draftPatientPreview) {
      setDraftPatientPreview({
        ...draftPatientPreview,
        heightCm: clampedH,
        weightKg: clampedW,
      });
    }
    updateVital('bodyTemp', Math.max(30, Math.min(43, tempDraft)));
    updateVital('bloodSugar', Math.max(20, Math.min(600, sugarDraft)));
    updateVital('urineOutput', Math.max(100, Math.min(5000, urineDraft)));
    setTrendPoints((prev) => {
      if (prev.length === 0) return [{ day: 'Today', weight: clampedW }];
      const next = [...prev];
      next[next.length - 1] = { day: 'Today', weight: clampedW };
      return next;
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const deltaToGoal = Math.abs(Number((weightDraft - goalWeightKg).toFixed(1)));
  const goalProgressPct = useMemo(() => {
    const denom = Math.abs(startWeightKg - goalWeightKg);
    if (denom < 0.1) return 100;
    const done = Math.abs(startWeightKg - weightDraft);
    return Math.max(0, Math.min(100, Math.round((done / denom) * 100)));
  }, [startWeightKg, weightDraft, goalWeightKg]);

  const displayedTrend = useMemo(() => {
    if (trendRange === '7d') return trendPoints;
    return [
      { day: 'D-28', weight: Number((weightDraft + 2.4).toFixed(1)) },
      { day: 'D-21', weight: Number((weightDraft + 1.9).toFixed(1)) },
      { day: 'D-14', weight: Number((weightDraft + 1.5).toFixed(1)) },
      ...trendPoints,
    ];
  }, [trendRange, trendPoints, weightDraft]);

  const stageNurseMode =
    clipState && (clipState.clipPlaying || clipState.clipProgress > 0) && clipState.nurseMode
      ? clipState.nurseMode
      : viewMode;

  return (
    <div className="flex h-[calc(100dvh-7.5rem-env(safe-area-inset-bottom,0px))] flex-col overflow-hidden bg-[#05080F] text-slate-100 lg:h-[calc(100dvh-3.5rem)]">
      {/* Top 56px Header */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#070E1F] px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
            aria-label="Back to Insights"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h1 className="truncate text-sm font-bold text-white sm:text-base">Body Measurements</h1>
        </div>
        <div className="min-w-0 max-w-[55%] truncate rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300 sm:max-w-none sm:px-3 sm:text-xs">
          {activeName ? `${activeName} • ` : ''}
          {activeAge}y • {activeSex === 'female' ? 'Female' : 'Male'} • {heightDraft} cm • {weightDraft} kg
        </div>
      </header>

      {/* Main Responsive Body: Phone stacked (no page scroll) | Tablet 58/42 | Desktop 60/40 */}
      <div className="flex min-h-0 flex-1 flex-col md:grid md:grid-cols-12">
        {/* 3D STAGE */}
        <div
          ref={stageRef}
          className={`relative touch-none overflow-hidden bg-[#0b1018] ${
            isCssFallback
              ? 'fixed inset-0 z-50 h-dvh w-screen'
              : isFullscreen
                ? 'h-dvh w-screen'
                : 'h-[38dvh] min-h-[240px] shrink-0 md:col-span-7 md:h-full xl:col-span-7'
          }`}
        >
          {/* Top-left Real BMI + Weight chips */}
          <div className="pointer-events-none absolute left-3 top-3 z-10 flex flex-wrap items-center gap-1.5">
            <span
              className="rounded-full border border-white/15 px-3 py-1 text-xs font-bold backdrop-blur-md"
              style={{
                backgroundColor: `${realMorph.bmiColorHex}28`,
                color: realMorph.bmiColorHex,
              }}
            >
              BMI {realMorph.rawBmi} ({realMorph.bmiCategory})
            </span>
            <span className="rounded-full border border-white/15 bg-[#060D1F]/85 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-md">
              {effectiveWeightForMorph} kg
            </span>
            {showGoalWeight && (
              <span className="rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-1 text-xs font-semibold text-emerald-200 backdrop-blur-md">
                Goal: {goalWeightKg} kg, {deltaToGoal} kg to go
              </span>
            )}
          </div>

          {/* Right-edge floating vertical camera dock */}
          <div className="absolute right-2.5 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-1.5 rounded-2xl border border-white/15 bg-[#060D1F]/85 p-1.5 backdrop-blur-md">
            {(
              [
                ['Front', () => setPreset('front')],
                ['Back', () => setPreset('back')],
                ['Side', () => flyTo([1.8, 1.0, 0.2], [0, 0.9, 0])],
                ['Fit', () => resetView()],
              ] as const
            ).map(([lbl, fn]) => (
              <button
                key={lbl}
                type="button"
                onClick={fn}
                className="min-h-[36px] rounded-xl px-2.5 text-[11px] font-semibold text-slate-200 hover:bg-[#1E88FF] hover:text-white"
              >
                {lbl}
              </button>
            ))}
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label="Toggle fullscreen"
              className="flex min-h-[36px] items-center justify-center rounded-xl text-slate-200 hover:bg-[#1E88FF] hover:text-white"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          </div>

          {/* 3D Canvas (Single or Slim <-> High Compare) */}
          {webglSupported ? (
            <ModelErrorBoundary fallbackTitle="Body Measurements 3D Error">
              <Suspense
                fallback={
                  <div className="flex h-full items-center justify-center text-xs text-slate-400">
                    Loading 3D body...
                  </div>
                }
              >
                {compareMode ? (
                  <div className="relative h-full w-full">
                    <div className="absolute inset-0">
                      <AnatomyCanvas fitDependency={`cmp-${heightDraft}`}>
                        <ZAnatomyBody bodyMorph={highMorph} nurseMode={viewMode} />
                      </AnatomyCanvas>
                    </div>
                    <div
                      className="absolute inset-0"
                      style={{ clipPath: `inset(0 ${100 - compareSplitPct}% 0 0)` }}
                    >
                      <AnatomyCanvas fitDependency={`cmp-${heightDraft}`}>
                        <ZAnatomyBody bodyMorph={slimMorph} nurseMode={viewMode} />
                      </AnatomyCanvas>
                    </div>
                    <div
                      className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-white"
                      style={{ left: `${compareSplitPct}%` }}
                    />
                    <div className="absolute bottom-14 left-4 right-14 z-10 flex items-center gap-2 rounded-xl bg-[#060D1F]/85 px-3 py-1.5 backdrop-blur-md">
                      <span className="text-[10px] font-bold text-sky-300">BMI 18</span>
                      <input
                        type="range"
                        min={10}
                        max={90}
                        value={compareSplitPct}
                        onChange={(e) => setCompareSplitPct(Number(e.target.value))}
                        className="h-1.5 flex-1 accent-[#1E88FF]"
                      />
                      <span className="text-[10px] font-bold text-rose-300">BMI 35</span>
                    </div>
                  </div>
                ) : (
                  <AnatomyCanvas fitDependency={`${heightDraft}-${stageNurseMode}`}>
                    <ZAnatomyBody
                      bodyMorph={stageMorph}
                      nurseMode={stageNurseMode}
                      meshOverrides={clipState?.meshOverrides}
                    />
                  </AnatomyCanvas>
                )}
              </Suspense>
            </ModelErrorBoundary>
          ) : (
            <WebGLUnavailableCard />
          )}

          {/* Bottom View Toggle: External | Internal */}
          <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/15 bg-[#060D1F]/90 p-1 backdrop-blur-md">
            {(
              [
                ['external', 'External'],
                ['internal', 'Internal'],
              ] as const
            ).map(([m, lbl]) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`min-h-[34px] rounded-full px-4 text-xs font-semibold transition ${
                  viewMode === m ? 'bg-[#1E88FF] text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {/* RIGHT / BOTTOM PANEL */}
        <div className="flex min-h-0 flex-1 flex-col border-t border-white/10 bg-[#070E1F] md:col-span-5 md:border-l md:border-t-0 xl:col-span-5 xl:max-w-[560px]">
          {/* Segmented 44px Tabs */}
          <div className="grid h-11 shrink-0 grid-cols-3 gap-1 border-b border-white/10 bg-[#050A17] p-1">
            {(
              [
                ['measure', 'Measure'],
                ['bmi', 'BMI & Body'],
                ['goal', 'Goal & Trend'],
              ] as const
            ).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveSubTab(id)}
                className={`rounded-xl text-xs font-semibold transition ${
                  activeSubTab === id
                    ? 'bg-[#1E88FF] text-white'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {/* Scrollable Sheet Content */}
          <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
            {activeSubTab === 'measure' && (
              <div className="space-y-3">
                {/* Active Patient Sync Summary */}
                <div className="rounded-2xl border border-cyan-500/25 bg-cyan-950/20 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                        Active Patient Measurements
                      </div>
                      <div className="text-xs font-semibold text-white">
                        {activeName || 'Active Patient'} • {activeAge} yrs •{' '}
                        {activeSex === 'female' ? 'Female' : 'Male'}
                      </div>
                    </div>
                    <div className="text-right text-[10px] text-slate-400">
                      <div>Last updated</div>
                      <div className="font-medium text-slate-200">{lastUpdatedLabel}</div>
                    </div>
                  </div>

                  <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl border border-white/10 bg-slate-900/60 px-2 py-1.5">
                      <div className="text-[10px] text-slate-400">Waist</div>
                      <div className="text-xs font-semibold text-white">
                        {activeWaistCm !== null ? `${activeWaistCm} cm` : 'Not recorded'}
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-slate-900/60 px-2 py-1.5">
                      <div className="text-[10px] text-slate-400">Hip</div>
                      <div className="text-xs font-semibold text-white">
                        {activeHipCm !== null ? `${activeHipCm} cm` : 'Not recorded'}
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-slate-900/60 px-2 py-1.5">
                      <div className="text-[10px] text-slate-400">Chest</div>
                      <div className="text-xs font-semibold text-white">
                        {activeChestCm !== null ? `${activeChestCm} cm` : 'Not recorded'}
                      </div>
                    </div>
                  </div>

                  {activeAge < 18 && (
                    <div className="mt-2 rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
                      Pediatric age (&lt; 18 years): adult BMI thresholds do not apply directly; use age-and-sex percentile charts clinically.
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {/* Height */}
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-2.5">
                    <div className="text-xs text-slate-400">Height (cm)</div>
                    <div className="mt-1 flex items-center justify-between gap-1">
                      <button
                        type="button"
                        aria-label="Decrease height"
                        onClick={() => setHeightDraft((v) => Math.max(100, v - 1))}
                        className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <input
                        type="number"
                        value={heightDraft}
                        onChange={(e) => setHeightDraft(Number(e.target.value))}
                        className="w-14 bg-transparent text-center text-base font-bold text-white outline-none"
                      />
                      <button
                        type="button"
                        aria-label="Increase height"
                        onClick={() => setHeightDraft((v) => Math.min(220, v + 1))}
                        className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    {errors.height && <div className="mt-1 text-[11px] text-rose-400">{errors.height}</div>}
                  </div>

                  {/* Weight */}
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-2.5">
                    <div className="text-xs text-slate-400">Weight (kg)</div>
                    <div className="mt-1 flex items-center justify-between gap-1">
                      <button
                        type="button"
                        aria-label="Decrease weight"
                        onClick={() => setWeightDraft((v) => Math.max(20, v - 1))}
                        className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <input
                        type="number"
                        value={weightDraft}
                        onChange={(e) => setWeightDraft(Number(e.target.value))}
                        className="w-14 bg-transparent text-center text-base font-bold text-white outline-none"
                      />
                      <button
                        type="button"
                        aria-label="Increase weight"
                        onClick={() => setWeightDraft((v) => Math.min(250, v + 1))}
                        className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    {errors.weight && <div className="mt-1 text-[11px] text-rose-400">{errors.weight}</div>}
                  </div>

                  {/* Body Fat % (Optional) */}
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-2.5">
                    <div className="text-xs text-slate-400">Body Fat % (opt.)</div>
                    <input
                      type="number"
                      placeholder={`Auto: ${realMorph.estimatedBodyFatPct}%`}
                      value={fatDraft}
                      onChange={(e) => setFatDraft(e.target.value)}
                      className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-slate-900 px-2.5 text-sm font-semibold text-white outline-none"
                    />
                    <div className="mt-0.5 text-[10px] text-slate-400">
                      Auto estimate: {realMorph.estimatedBodyFatPct}%
                    </div>
                  </div>

                  {/* Temp */}
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-2.5">
                    <div className="text-xs text-slate-400">Temp (°C)</div>
                    <div className="mt-1 flex items-center justify-between gap-1">
                      <button
                        type="button"
                        onClick={() => setTempDraft((v) => Number((v - 0.2).toFixed(1)))}
                        className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="text-sm font-bold text-white">{tempDraft}</span>
                      <button
                        type="button"
                        onClick={() => setTempDraft((v) => Number((v + 0.2).toFixed(1)))}
                        className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    {errors.temp && <div className="mt-1 text-[11px] text-rose-400">{errors.temp}</div>}
                  </div>

                  {/* Blood Sugar */}
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-2.5">
                    <div className="text-xs text-slate-400">Sugar (mg/dL)</div>
                    <div className="mt-1 flex items-center justify-between gap-1">
                      <button
                        type="button"
                        onClick={() => setSugarDraft((v) => Math.max(20, v - 5))}
                        className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="text-sm font-bold text-white">{sugarDraft}</span>
                      <button
                        type="button"
                        onClick={() => setSugarDraft((v) => Math.min(600, v + 5))}
                        className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    {errors.sugar && <div className="mt-1 text-[11px] text-rose-400">{errors.sugar}</div>}
                  </div>

                  {/* Urine Output */}
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-2.5">
                    <div className="text-xs text-slate-400">Urine (mL/d)</div>
                    <div className="mt-1 flex items-center justify-between gap-1">
                      <button
                        type="button"
                        onClick={() => setUrineDraft((v) => Math.max(100, v - 100))}
                        className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="text-sm font-bold text-white">{urineDraft}</span>
                      <button
                        type="button"
                        onClick={() => setUrineDraft((v) => Math.min(4000, v + 100))}
                        className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSave}
                  className="sticky bottom-0 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1E88FF] py-2.5 text-sm font-bold text-white shadow-lg hover:bg-sky-500"
                >
                  <Save className="h-4 w-4" />
                  {savedToast ? 'Saved!' : 'Save Measurements'}
                </button>
              </div>
            )}

            {activeSubTab === 'bmi' && (
              <BmiImpactPanel
                heightCm={heightDraft}
                weightKg={weightDraft}
                ageYears={profile.age}
                sex={profile.sex}
                onClipStateChange={setClipState}
              />
            )}

            {activeSubTab === 'goal' && (
              <div className="space-y-3">
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs text-slate-300">
                      Goal Weight (kg)
                      <input
                        type="number"
                        min={20}
                        max={250}
                        value={goalWeightKg}
                        onChange={(e) => setGoalWeightKg(Number(e.target.value) || 70)}
                        className="ml-2 w-20 rounded-xl border border-white/15 bg-slate-900 px-2.5 py-1.5 text-sm font-bold text-white"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowGoalWeight((v) => !v)}
                      className={`min-h-[44px] rounded-xl px-3.5 text-xs font-semibold ${
                        showGoalWeight
                          ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                          : 'bg-[#1E88FF] text-white'
                      }`}
                    >
                      {showGoalWeight ? 'Showing Goal' : 'Show goal weight'}
                    </button>
                  </div>

                  {goalBmi < 18.5 && (
                    <p className="rounded-xl bg-amber-500/15 px-3 py-1.5 text-xs text-amber-200">
                      Goal BMI ({goalBmi}) is below 18.5 — Please check with a doctor or dietitian.
                    </p>
                  )}

                  {/* Progress bar */}
                  <div>
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>Start: {startWeightKg} kg</span>
                      <span className="font-semibold text-white">
                        Goal: {goalWeightKg} kg, {deltaToGoal} kg to go
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${goalProgressPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Weight Trend Graph */}
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">Weight Trend (tap point to edit)</span>
                    <div className="flex gap-1">
                      {(['7d', '30d'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setTrendRange(r)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                            trendRange === r ? 'bg-[#1E88FF] text-white' : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          {r.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>

                  {displayedTrend.length === 0 ? (
                    <div className="flex h-28 items-center justify-center text-xs text-slate-400">
                      Log your weight
                    </div>
                  ) : (
                    <div className="h-32 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={displayedTrend}
                          onClick={(state) => {
                            if (state && typeof state.activeTooltipIndex === 'number') {
                              setEditingPointIdx(state.activeTooltipIndex);
                            }
                          }}
                        >
                          <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#0f172a',
                              border: '1px solid rgba(255,255,255,0.15)',
                              borderRadius: '8px',
                              fontSize: '11px',
                            }}
                          />
                          <Area type="monotone" dataKey="weight" stroke="#1E88FF" fill="#1E88FF" fillOpacity={0.22} strokeWidth={2} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {editingPointIdx !== null && trendPoints[editingPointIdx] && (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-300">Edit {trendPoints[editingPointIdx].day}:</span>
                      <input
                        type="number"
                        value={trendPoints[editingPointIdx].weight}
                        onChange={(e) => {
                          const w = Number(e.target.value);
                          setTrendPoints((prev) =>
                            prev.map((p, idx) => (idx === editingPointIdx ? { ...p, weight: w } : p))
                          );
                        }}
                        className="w-20 rounded-lg border border-white/15 bg-slate-900 px-2 py-1 text-white"
                      />
                      <button
                        type="button"
                        onClick={() => setEditingPointIdx(null)}
                        className="rounded-lg bg-white/10 px-2.5 py-1 text-white"
                      >
                        Done
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setCompareMode((v) => !v)}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/10 text-xs font-semibold text-white hover:bg-white/20"
                >
                  <SplitSquareHorizontal className="h-4 w-4" />
                  {compareMode ? 'Exit Slim ↔ High Compare' : 'Slim ↔ High Compare (BMI 18 vs 35)'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowGoalWeight(false);
                    setCompareMode(false);
                    resetView();
                  }}
                  className="flex min-h-[36px] w-full items-center justify-center gap-1.5 text-xs text-slate-400 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset preview
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
