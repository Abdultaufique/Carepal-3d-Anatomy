import {
  Activity,
  ArrowLeft,
  ChevronRight,
  Ear,
  HeartPulse,
  Moon,
  Pill,
  Ruler,
  Sparkles,
  Thermometer,
  TrendingUp,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { BodyMeasurementsDashboard } from '../components/bmi/BodyMeasurementsDashboard';
import { VitalsDetailView } from '../components/vitals/VitalsDetailView';
import { MedicationTrackerCard } from '../components/medicine/MedicationTrackerCard';
import { CanvasStageToolbar } from '../components/ui/CanvasStageToolbar';
import { EFFECTS_MAP } from '../data/effectsMap';
import rangesData from '../data/ranges.json';
import { useBodyEffects } from '../hooks/useBodyEffects';
import { useFullscreen } from '../hooks/useFullscreen';
import { useWebGLSupport } from '../hooks/useWebGLSupport';
import { ModelErrorBoundary, WebGLUnavailableCard } from '../scenes/WebGLFallback';
import { useAppStore } from '../stores/useAppStore';
import { useCameraStore } from '../stores/useCameraStore';
import { useExplorerStore } from '../stores/useExplorerStore';
import type { VitalKey } from '../types';
import { computeActivityMetrics } from '../utils/activityMetrics';
import { calculateBmi, getSafeListeningTime } from '../utils/healthCalculators';
import { evaluateVitalStatus, STATUS_COLORS, VITAL_CONFIGS } from '../utils/vitalsEvaluator';

const AnatomyCanvas = lazy(() =>
  import('../scene/AnatomyCanvas').then((m) => ({ default: m.AnatomyCanvas }))
);
const ZAnatomyBody = lazy(() =>
  import('../scene/ZAnatomyBody').then((m) => ({ default: m.ZAnatomyBody }))
);
const PhysiologyParticles = lazy(() =>
  import('../scene/PhysiologyParticles').then((m) => ({ default: m.PhysiologyParticles }))
);

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Activity,
  'Body Measurements': Ruler,
  Hearing: Ear,
  Heart: HeartPulse,
  Medications: Pill,
  Sleep: Moon,
  'Other Data': Sparkles,
  Vitals: Thermometer,
};

export function InsightsPage() {
  const {
    vitals,
    updateVital,
    vitalHistory,
    setSelectedVitalChart,
    activeInsightsCategory,
    setActiveInsightsCategory,
    profile,
    fallsCount,
    lastFallSide,
    incrementFall,
    resetFalls,
    setActiveTab,
    selectedVitalKey,
    setSelectedVitalKey,
    clearVitalFocus,
    heartAnimationSpeed,
    setHeartAnimationSpeed,
    dailyStepGoal,
    setDailyStepGoal,
    walkingCadenceSpm,
    setWalkingCadenceSpm,
    activeMinutes,
    setActiveMinutes,
    bodyMeasurementsReturnToNurse,
    setBodyMeasurementsReturnToNurse,
    draftPatientPreview,
    assessments,
    activeAssessmentId,
  } = useAppStore();

  const { heartbeatOn, toggleHeartbeat } = useExplorerStore();

  const { flyTo, resetView } = useCameraStore();
  const stageRef = useRef<HTMLDivElement>(null);
  const { isFullscreen, isCssFallback, toggleFullscreen } = useFullscreen(stageRef);
  const webglSupported = useWebGLSupport();
  const [showActivityStructures, setShowActivityStructures] = useState(false);
  const categories = rangesData.carepalCategories;

  // Auto-focus 3D camera when entering a specific category
  useEffect(() => {
    if (!activeInsightsCategory) return;
    if (activeInsightsCategory === 'Hearing') {
      flyTo([0.38, 1.66, 0.34], [0.05, 1.63, 0.0]);
    } else if (activeInsightsCategory === 'Heart') {
      flyTo([0.32, 1.38, 0.65], [0.015, 1.33, 0.05]);
    } else if (activeInsightsCategory === 'Sleep') {
      flyTo([0.35, 1.72, 0.58], [0, 1.67, -0.01]);
    } else if (activeInsightsCategory === 'Vitals') {
      flyTo([0.55, 1.25, 1.25], [0, 1.15, 0]);
    } else if (activeInsightsCategory === 'Activity') {
      flyTo([0.65, 0.72, 1.85], [0, 0.56, 0]);
    } else {
      resetView();
    }
  }, [activeInsightsCategory, flyTo, resetView]);

  const activePatientMeasurements = useMemo(() => {
    if (draftPatientPreview) return draftPatientPreview;
    const activeAssessment = assessments.find((a) => a.id === activeAssessmentId);
    if (activeAssessment) return activeAssessment;
    return profile;
  }, [draftPatientPreview, assessments, activeAssessmentId, profile]);

  const bmiInfo = calculateBmi(activePatientMeasurements.weightKg, activePatientMeasurements.heightCm);
  const hearingInfo = getSafeListeningTime(vitals.hearingDb);
  const { legendItems, whatYouHear, perMesh } = useBodyEffects(activeInsightsCategory);
  const isDebug =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('debug') === '1';

  const categoryVitals = useMemo(
    () => VITAL_CONFIGS.filter((v) => v.category === activeInsightsCategory),
    [activeInsightsCategory]
  );

  const activeVitalCfg = useMemo(
    () =>
      categoryVitals.find((v) => v.key === selectedVitalKey) ??
      categoryVitals[0] ??
      null,
    [categoryVitals, selectedVitalKey]
  );

  const activeVitalEffect = activeVitalCfg ? EFFECTS_MAP[activeVitalCfg.key] : undefined;

  const handleSelectVitalCard = (key: VitalKey) => {
    setSelectedVitalKey(key);
    const fx = EFFECTS_MAP[key];
    if (fx?.cameraFocus) {
      flyTo(fx.cameraFocus.pos, fx.cameraFocus.target);
    }
  };

  const activitySummary = useMemo(
    () =>
      computeActivityMetrics({
        dailySteps: vitals.steps,
        dailyGoal: dailyStepGoal,
        cadenceSpm: walkingCadenceSpm,
        activeMinutes,
        weightKg: profile.weightKg,
      }),
    [vitals.steps, dailyStepGoal, walkingCadenceSpm, activeMinutes, profile.weightKg]
  );

  const getMiniValue = (catId: string): string => {
    if (catId === 'Heart') return `${vitals.heartRate} bpm • ${vitals.systolicBp}/${vitals.diastolicBp}`;
    if (catId === 'Vitals') return `SpO2 ${vitals.spo2}% • ${vitals.bodyTemp}°C`;
    if (catId === 'Hearing') return `${vitals.hearingDb} dB (${hearingInfo.zone})`;
    if (catId === 'Body Measurements') return `BMI ${bmiInfo.bmi} (${bmiInfo.category})`;
    if (catId === 'Sleep') return `${vitals.sleepHours} hrs`;
    if (catId === 'Activity') return `${vitals.steps.toLocaleString()} steps (${activitySummary.completionPercentage}%)`;
    if (catId === 'Other Data') return `Falls: ${fallsCount} • Glucose ${vitals.bloodSugar}`;
    return 'Active schedule';
  };

  if (activeInsightsCategory === 'Body Measurements') {
    return (
      <BodyMeasurementsDashboard
        onBack={() => {
          if (bodyMeasurementsReturnToNurse) {
            setBodyMeasurementsReturnToNurse(false);
            setActiveInsightsCategory(null);
            setActiveTab('nurse');
          } else {
            setActiveInsightsCategory(null);
          }
        }}
      />
    );
  }

  if (activeInsightsCategory === 'Vitals') {
    return <VitalsDetailView onBack={() => setActiveInsightsCategory(null)} />;
  }

  // LEVEL 1: CarePal Health Categories Home
  if (!activeInsightsCategory) {
    const vitalsCat = categories.find((c) => c.id === 'Vitals');
    const remainingCategories = categories.filter((c) => c.id !== 'Vitals');
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-3 pb-24 pt-4 sm:px-6">
        {vitalsCat && (
          <button
            type="button"
            onClick={() => setActiveInsightsCategory('Vitals')}
            className="glass-card glass-card-hover flex w-full items-center justify-between gap-3 rounded-3xl border border-white/10 bg-[#121c2e]/90 p-4 text-left"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10"
                style={{ backgroundColor: `${vitalsCat.color}22`, color: vitalsCat.color }}
              >
                <HeartPulse className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-white">Vitals</div>
                <div className="truncate text-xs text-slate-400">
                  Blood pressure, pulse &amp; more
                </div>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-slate-500" />
          </button>
        )}

        <div>
          <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Health Categories
          </h1>
          <p className="text-xs text-slate-400">
            Tap any CarePal category to inspect metrics with a live reactive 3D body
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {remainingCategories.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.id] || Activity;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveInsightsCategory(cat.id)}
                className="glass-card glass-card-hover flex items-center justify-between gap-3 rounded-3xl p-4 text-left"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10"
                    style={{ backgroundColor: `${cat.color}22`, color: cat.color }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white">{cat.title}</div>
                    <div className="truncate text-xs text-slate-400">{cat.subtitle}</div>
                    <div className="mt-0.5 text-[11px] font-semibold text-[#60B5FF]">
                      {getMiniValue(cat.id)}
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-slate-500" />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // LEVEL 2: Category Detail + Live 3D Body Panel
  return (
    <div className="mx-auto max-w-[1520px] space-y-4 px-3 pb-24 pt-3 sm:px-6">
      {/* Stack Header with Back Arrow */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setActiveInsightsCategory(null)}
          className="flex min-h-[38px] items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4 text-[#1E88FF]" />
          <span>Health Categories</span>
        </button>

        <h1 className="text-base font-bold text-white sm:text-xl">
          {activeInsightsCategory}
        </h1>
      </div>

      {/* Hint Bar */}
      <div className="rounded-2xl border border-[#1E88FF]/25 bg-[#1E88FF]/10 px-3.5 py-2 text-[11px] text-sky-200">
        Tap graph icon for 7-day trend • Drag sliders to adjust value &amp; watch the 3D body react live
      </div>

      {/* Desktop: 3-Col (Left Vital Cards | Center Live 3D Body | Right Explanation) | Mobile: Stacked */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* CENTER: Live 3D Panel */}
        <div className="order-1 space-y-2 lg:order-2 lg:col-span-5">
          <CanvasStageToolbar
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
            showRegions={false}
          />
          {selectedVitalKey === 'heartRate' && (
            <div className="glass-card flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-400/35 bg-rose-950/25 px-3 py-2 text-xs">
              <div className="flex items-center gap-2">
                <HeartPulse className="h-4 w-4 animate-pulse text-rose-400" />
                <span className="font-bold text-white">Heart Focus Mode</span>
                <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[11px] font-semibold text-rose-200">
                  {vitals.heartRate} BPM
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleHeartbeat}
                  className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
                >
                  {heartbeatOn ? 'Pause' : 'Play'}
                </button>
                {[0.5, 1, 1.5].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setHeartAnimationSpeed(spd)}
                    className={`rounded-lg px-2 py-1 text-[10px] font-semibold ${
                      heartAnimationSpeed === spd
                        ? 'bg-[#1E88FF] text-white'
                        : 'border border-white/10 bg-white/5 text-slate-300'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    clearVitalFocus();
                    resetView();
                  }}
                  className="rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/25"
                >
                  Return to Full Body
                </button>
              </div>
            </div>
          )}
          <div
            ref={stageRef}
            className={`glass-card overflow-hidden border border-white/15 bg-[#05080F] ${
              isCssFallback
                ? 'fixed inset-0 z-50 h-screen w-screen rounded-none'
                : isFullscreen
                  ? 'h-screen w-screen rounded-none'
                  : 'sticky top-16 h-[320px] rounded-3xl sm:h-[480px]'
            }`}
          >
            {webglSupported ? (
              <ModelErrorBoundary fallbackTitle="Insights 3D Panel Error">
                <Suspense
                  fallback={
                    <div className="flex h-full items-center justify-center text-xs text-slate-400">
                      Loading 3D body...
                    </div>
                  }
                >
                  <AnatomyCanvas>
                    <ZAnatomyBody
                      activityFocus={activeInsightsCategory === 'Activity'}
                      highlightMeshes={activeVitalEffect?.organMeshNames ?? []}
                    >
                      <PhysiologyParticles />
                    </ZAnatomyBody>
                  </AnatomyCanvas>
                </Suspense>
              </ModelErrorBoundary>
            ) : (
              <WebGLUnavailableCard />
            )}
          </div>

          {/* Live Effect Legend under 3D Canvas */}
          {legendItems.length > 0 && (
            <div className="glass-card flex flex-wrap items-center gap-2 rounded-2xl px-3 py-2 text-[11px]">
              <span className="font-semibold text-slate-400">Live effect:</span>
              {legendItems.map((item) => (
                <span
                  key={item.key}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-medium text-slate-100"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: item.colorHex }}
                  />
                  {item.text}
                </span>
              ))}
            </div>
          )}

          {/* ?debug=1 Mesh Verification Overlay */}
          {isDebug && (
            <div className="rounded-2xl border border-amber-400/30 bg-amber-950/30 p-2.5 text-[10px] text-amber-200">
              <strong>Debug Active Meshes:</strong>{' '}
              {Object.entries(perMesh)
                .map(([m, fx]) => `${m}=${fx.status}(${fx.colorHex})`)
                .join(' • ')}
            </div>
          )}
        </div>

        {/* LEFT: Editable Metric Cards */}
        <div className="order-2 space-y-3 lg:order-1 lg:col-span-4">
          {categoryVitals.map((cfg) => {
            const val = vitals[cfg.key];
            const status = evaluateVitalStatus(val, cfg);
            const color = STATUS_COLORS[status];
            const isSelected = activeVitalCfg?.key === cfg.key;
            const hist = vitalHistory[cfg.key] || [];
            const avg =
              hist.length > 0
                ? (hist.reduce((a, b) => a + b.value, 0) / hist.length).toFixed(
                    cfg.step < 1 ? 1 : 0
                  )
                : val;

            return (
              <div
                key={cfg.key}
                onClick={() => handleSelectVitalCard(cfg.key)}
                className={`glass-card cursor-pointer rounded-3xl border p-4 transition ${
                  isSelected
                    ? 'border-[#1E88FF] ring-1 ring-[#1E88FF]/40 bg-[#0B162B]/80'
                    : color.borderClass
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: color.hex }}
                      />
                      <span className="text-sm font-bold text-white">{cfg.label}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${color.bgClass} ${color.textClass}`}
                      >
                        {color.label}
                      </span>
                    </div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-white">{val}</span>
                      <span className="text-xs text-slate-400">{cfg.unit}</span>
                      <span className="text-[11px] text-slate-400">
                        • 7d Avg: <strong className="text-slate-200">{avg}</strong>
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedVitalChart(cfg.key)}
                    className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-sky-300 hover:bg-white/10"
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    Details
                  </button>
                </div>

                <input
                  type="range"
                  aria-label={`${cfg.label} slider`}
                  min={cfg.minInput}
                  max={cfg.maxInput}
                  step={cfg.step}
                  value={val}
                  onChange={(e) => {
                    if (selectedVitalKey !== cfg.key) handleSelectVitalCard(cfg.key);
                    updateVital(cfg.key, Number(e.target.value));
                  }}
                  className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-[#1E88FF]"
                />
                <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                  <span>
                    {cfg.key === 'steps'
                      ? `Goal: ${dailyStepGoal.toLocaleString()} steps`
                      : `Ref: ${cfg.normalMin}–${cfg.normalMax} ${cfg.unit}`}
                  </span>
                  <span className="text-sky-300">{isSelected ? 'Focused in 3D' : 'Click to focus'}</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">{cfg.description}</p>
              </div>
            );
          })}
        </div>

        {/* RIGHT: Selected Vital Explanation & Category Details */}
        <div className="order-3 space-y-3 lg:order-3 lg:col-span-3">
          {activeVitalCfg && activeInsightsCategory !== 'Activity' && (
            <div className="glass-card space-y-3 rounded-3xl border border-white/15 p-4">
              {(() => {
                const vVal = vitals[activeVitalCfg.key];
                const vStatus = evaluateVitalStatus(vVal, activeVitalCfg);
                const vColor = STATUS_COLORS[vStatus];
                const organs = activeVitalEffect?.organMeshNames ?? [];
                return (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#60B5FF]">
                        Physiological Response
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${vColor.bgClass} ${vColor.textClass}`}
                      >
                        {vColor.label}
                      </span>
                    </div>

                    <div>
                      <h2 className="text-sm font-bold text-white">{activeVitalCfg.label}</h2>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        {activeVitalCfg.description}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-xs">
                      <div className="font-semibold text-slate-200">Current Reading</div>
                      <div className="mt-0.5 text-lg font-bold text-white">
                        {vVal} <span className="text-xs font-normal text-slate-400">{activeVitalCfg.unit}</span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400">
                        Normal reference: {activeVitalCfg.normalMin}–{activeVitalCfg.normalMax} {activeVitalCfg.unit}
                      </div>
                    </div>

                    {organs.length > 0 && (
                      <div>
                        <div className="text-[11px] font-semibold text-slate-300">
                          Affected Anatomical Structures
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {organs.slice(0, 6).map((mesh) => (
                            <span
                              key={mesh}
                              className="rounded-full border border-sky-400/25 bg-sky-500/10 px-2 py-0.5 text-[10px] text-sky-200"
                            >
                              {mesh}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-3 text-[11px] leading-relaxed text-slate-300">
                      <strong className="text-white">Educational Note:</strong>{' '}
                      {vStatus === 'normal'
                        ? `${activeVitalCfg.label} is within the normal reference range. Organ perfusion and baseline activity remain balanced.`
                        : vStatus === 'low'
                          ? `${activeVitalCfg.label} is below the normal threshold. The highlighted structures reflect reduced physiological drive or demand.`
                          : `${activeVitalCfg.label} is elevated above normal range. Highlighted organs show increased workload or compensatory response. Consult a clinician for persistent abnormal readings.`}
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          {/* Category-specific interactive extras */}
          {activeInsightsCategory === 'Hearing' && (
            <div className="glass-card rounded-3xl p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">
                  Safe Listening Guidance ({hearingInfo.zone})
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-sky-300">
                  {whatYouHear}
                </span>
              </div>
              <p className="text-xs" style={{ color: hearingInfo.colorHex }}>
                {hearingInfo.safeDurationLabel}
              </p>
            </div>
          )}

          {activeInsightsCategory === 'Activity' && (
            <div className="glass-card space-y-3 rounded-3xl border border-white/15 p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#60B5FF]">
                    Activity &amp; Steps
                  </span>
                  <div className="mt-0.5 text-xl font-bold text-white">
                    {activitySummary.dailySteps.toLocaleString()}{' '}
                    <span className="text-xs font-normal text-slate-400">
                      / {activitySummary.dailyGoal.toLocaleString()} steps
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    clearVitalFocus();
                    resetView();
                  }}
                  className="rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1 text-[10px] font-semibold text-cyan-200 hover:bg-cyan-500/25"
                >
                  Show Full Body
                </button>
              </div>

              {/* Single Progress Bar */}
              <div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">{activitySummary.activityLevel}</span>
                  <span className="font-bold text-sky-300">
                    {activitySummary.completionPercentage}% of goal
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-[#1E88FF] transition-all"
                    style={{ width: `${activitySummary.completionPercentage}%` }}
                  />
                </div>
              </div>

              {/* Secondary Metrics */}
              <div className="grid grid-cols-3 gap-1.5 text-xs">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2">
                  <div className="text-[10px] text-slate-400">Distance</div>
                  <div className="font-bold text-white">{activitySummary.estimatedDistanceKm} km</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2">
                  <div className="text-[10px] text-slate-400">Calories</div>
                  <div className="font-bold text-white">{activitySummary.estimatedCaloriesKcal} kcal</div>
                </div>
                <label className="block rounded-xl border border-white/10 bg-white/[0.03] p-2">
                  <span className="text-[10px] text-slate-400">Active min</span>
                  <input
                    type="number"
                    min={0}
                    max={300}
                    value={activeMinutes}
                    onChange={(e) => setActiveMinutes(Number(e.target.value))}
                    className="mt-0.5 w-full bg-transparent text-xs font-bold text-white outline-none"
                  />
                </label>
              </div>

              {/* Editable Goal & Optional Cadence */}
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                <label className="block rounded-xl border border-white/10 bg-white/[0.03] p-2">
                  <span className="text-[10px] text-slate-400">Daily Goal (steps)</span>
                  <input
                    type="number"
                    min={500}
                    max={30000}
                    step={500}
                    value={dailyStepGoal}
                    onChange={(e) => setDailyStepGoal(Number(e.target.value))}
                    className="mt-0.5 w-full bg-transparent text-xs font-bold text-white outline-none"
                  />
                </label>
                <label className="block rounded-xl border border-white/10 bg-white/[0.03] p-2">
                  <span className="text-[10px] text-slate-400">Cadence (spm, opt.)</span>
                  <input
                    type="number"
                    min={40}
                    max={180}
                    placeholder="e.g. 100"
                    value={walkingCadenceSpm ?? ''}
                    onChange={(e) => {
                      const raw = e.target.value.trim();
                      setWalkingCadenceSpm(raw ? Math.max(40, Math.min(180, Number(raw))) : null);
                    }}
                    className="mt-0.5 w-full bg-transparent text-xs font-bold text-white outline-none"
                  />
                </label>
              </div>

              {/* Anatomical Response + Expandable Structures */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-xs">
                <div className="font-semibold text-white">Anatomical Response</div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                  Walking activates the quadriceps, hamstrings, gluteal and calf muscles, along
                  with the hip, knee and ankle joints.
                </p>
                <button
                  type="button"
                  onClick={() => setShowActivityStructures((v) => !v)}
                  className="mt-2 text-[11px] font-semibold text-sky-300 hover:underline"
                >
                  {showActivityStructures ? 'Hide affected structures' : 'View affected structures'}
                </button>
                {showActivityStructures && (
                  <p className="mt-1.5 text-[10px] leading-relaxed text-slate-400">
                    Rectus femoris, Vastus lateralis/medialis, Biceps femoris, Semitendinosus,
                    Gluteus maximus/medius, Gastrocnemius, Soleus, Hip bone, Femur, Patella, Tibia,
                    Talus, Calcaneus (bilateral). Static Z-Anatomy reference model (no articulated
                    gait rig).
                  </p>
                )}
              </div>
            </div>
          )}

          {activeInsightsCategory === 'Medications' && (
            <div className="space-y-3">
              <MedicationTrackerCard />
              <button
                type="button"
                onClick={() => setActiveTab('treat')}
                className="carepal-gradient-btn w-full rounded-2xl py-2.5 text-xs font-semibold text-white"
              >
                See how it works in the body (Treat) &rarr;
              </button>
            </div>
          )}

          {activeInsightsCategory === 'Other Data' && (
            <div className="glass-card space-y-3 rounded-3xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold text-white">Fall Risk Tracker</div>
                  <div className="text-xs text-slate-400">
                    Recorded falls: <strong>{fallsCount}</strong> (Last side: {lastFallSide})
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => incrementFall('left')}
                    className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-white hover:bg-white/10"
                  >
                    + Left Fall
                  </button>
                  <button
                    type="button"
                    onClick={() => incrementFall('right')}
                    className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-white hover:bg-white/10"
                  >
                    + Right Fall
                  </button>
                  <button
                    type="button"
                    onClick={resetFalls}
                    className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-slate-400 hover:text-white"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
