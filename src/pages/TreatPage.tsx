import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FastForward,
  Pause,
  Pill,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Video,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CanvasStageToolbar } from '../components/ui/CanvasStageToolbar';
import { MicroIllustrationPip } from '../components/ui/MicroIllustrationPip';
import { getTreatmentById, TREATMENT_SCRIPTS } from '../data/treatments';
import { useFullscreen } from '../hooks/useFullscreen';
import { useWebGLSupport } from '../hooks/useWebGLSupport';
import { TreatScene } from '../scenes/TreatScene';
import {
  ModelErrorBoundary,
  WebGLUnavailableCard,
} from '../scenes/WebGLFallback';
import { useAppStore } from '../stores/useAppStore';
import { useExplorerStore } from '../stores/useExplorerStore';
import type { TreatmentShot } from '../types/treatment';
import { evaluateTreatmentAtProgress } from '../utils/treatmentEngine';

export function TreatPage() {
  const { reducedMotion, language } = useAppStore();
  const { renderQuality, setRenderQuality } = useExplorerStore();

  const [search, setSearch] = useState('');
  const [routeFilter, setRouteFilter] = useState<'all' | 'oral' | 'inhaler' | 'injection' | 'other'>('all');
  const [selectedId, setSelectedId] = useState(TREATMENT_SCRIPTS[0].id);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.5 | 0.75 | 1 | 1.25 | 1.5>(1);
  const [followCamera, setFollowCamera] = useState(true);
  const [voiceOn, setVoiceOn] = useState(false);
  const [voiceVolume, setVoiceVolume] = useState(0.9);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [rightTab, setRightTab] = useState<'timeline' | 'precautions'>('timeline');
  const [activePrecautionShot, setActivePrecautionShot] = useState<TreatmentShot | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const { isFullscreen, isCssFallback, toggleFullscreen } = useFullscreen(stageRef);
  const webglSupported = useWebGLSupport();

  const filteredTreatments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return TREATMENT_SCRIPTS.filter((t) => {
      const routeMatch =
        routeFilter === 'all'
          ? true
          : routeFilter === 'oral'
            ? t.route === 'oral' || t.route === 'sublingual' || t.route === 'syrup'
            : routeFilter === 'inhaler'
              ? t.route === 'inhaler'
              : routeFilter === 'injection'
                ? t.route.startsWith('injection') || t.route === 'subcut'
                : t.route === 'topical' || t.route === 'eye_drops' || t.route === 'nasal' || t.route === 'patch';
      if (!routeMatch) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.medicine.name.toLowerCase().includes(q)
      );
    });
  }, [search, routeFilter]);

  const treatment = useMemo(() => getTreatmentById(selectedId), [selectedId]);
  const evaluated = useMemo(
    () => evaluateTreatmentAtProgress(treatment, progress, 0),
    [treatment, progress]
  );

  // Playback loop
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const totalDur = activePrecautionShot
        ? activePrecautionShot.durationSec
        : evaluated.totalDurationSec;
      setProgress((prev) => {
        // ~42% slower, calmer educational pacing at 1x
        const next = prev + (dt * speed) / Math.max(4, totalDur * 1.42);
        if (next >= 1) {
          setPlaying(false);
          return 1;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, activePrecautionShot, evaluated.totalDurationSec]);

  // Synchronized browser TTS narration (pauses on pause, cancels on scrub, selects natural voice)
  const lastSpokenKeyRef = useRef<string>('');
  const speakStage = (force = false) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const shot = activePrecautionShot ?? evaluated.shot;
    const key = `${treatment.id}:${shot.id}`;
    if (!force && lastSpokenKeyRef.current === key) return;
    lastSpokenKeyRef.current = key;
    window.speechSynthesis.cancel();
    const text = language === 'hi' && shot.captionHi ? shot.captionHi : shot.caption;
    const utter = new SpeechSynthesisUtterance(text);
    const langPrefix = language === 'hi' ? 'hi' : 'en';
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find(
        (v) =>
          v.lang.toLowerCase().startsWith(langPrefix) &&
          /natural|google|aria|jenny|sonia|rishi|heera/i.test(v.name)
      ) ?? voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
    if (preferred) utter.voice = preferred;
    utter.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    utter.rate = Math.max(0.75, Math.min(1.15, 0.88 * Math.sqrt(speed)));
    utter.pitch = 1.0;
    utter.volume = voiceVolume;
    window.speechSynthesis.speak(utter);
  };

  useEffect(() => {
    if (!voiceOn || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (!playing && !activePrecautionShot) {
      window.speechSynthesis.cancel();
      lastSpokenKeyRef.current = '';
      return;
    }
    speakStage(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceOn, playing, evaluated.shot.id, activePrecautionShot, language, voiceVolume, speed]);

  const handleSelectTreatment = (id: string) => {
    setSelectedId(id);
    setActivePrecautionShot(null);
    setProgress(0);
    setPlaying(false);
  };

  const handleSkipToEffect = () => {
    setActivePrecautionShot(null);
    const idx = treatment.shots.findIndex((s) => s.id === 'effect');
    if (idx >= 0) {
      const total = treatment.shots.reduce((a, s) => a + s.durationSec, 0);
      const before = treatment.shots.slice(0, idx).reduce((a, s) => a + s.durationSec, 0);
      setProgress(Math.min(0.95, (before + 0.2) / total));
    } else {
      setProgress(0.7);
    }
    setPlaying(true);
  };

  const handleStepStage = (delta: -1 | 1) => {
    setActivePrecautionShot(null);
    setPlaying(false);
    const nextIdx = Math.max(0, Math.min(treatment.shots.length - 1, evaluated.shotIndex + delta));
    const total = treatment.shots.reduce((a, s) => a + s.durationSec, 0);
    const before = treatment.shots.slice(0, nextIdx).reduce((a, s) => a + s.durationSec, 0);
    setProgress(Math.min(0.99, (before + 0.05) / Math.max(1, total)));
  };

  const treatmentPhaseLabel =
    progress < 0.25
      ? 'Before Treatment'
      : progress < 0.72
        ? 'During Treatment'
        : 'Improvement / Recovery (Educational)';

  const activeCaption = activePrecautionShot
    ? activePrecautionShot.caption
    : language === 'hi' && evaluated.shot.captionHi
      ? evaluated.shot.captionHi
      : evaluated.shot.caption;

  return (
    <div className="mx-auto max-w-[1560px] space-y-3 overflow-x-hidden px-3 pb-20 pt-3 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-white sm:text-2xl">
            How Treatment Works in Your Body
          </h1>
          <p className="text-[11px] text-slate-400 sm:text-xs">
            25 data-driven visual explainers • Real Z-Anatomy mesh effects
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !voiceOn;
              setVoiceOn(next);
              if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                window.speechSynthesis.cancel();
                lastSpokenKeyRef.current = '';
              }
            }}
            className={`flex items-center gap-1.5 rounded-2xl border px-3 py-1.5 text-xs font-semibold transition ${
              voiceOn
                ? 'border-[#1E88FF] bg-[#1E88FF]/20 text-sky-200'
                : 'border-white/15 bg-white/5 text-slate-300'
            }`}
          >
            {voiceOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            Voice
          </button>
          {voiceOn && (
            <>
              <input
                type="range"
                aria-label="Voice volume"
                min={0}
                max={1}
                step={0.1}
                value={voiceVolume}
                onChange={(e) => setVoiceVolume(Number(e.target.value))}
                className="h-1.5 w-16 cursor-pointer accent-[#1E88FF]"
              />
              <button
                type="button"
                onClick={() => speakStage(true)}
                title="Replay stage narration"
                className="rounded-2xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
              >
                Replay Voice
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setCaptionsOn((c) => !c)}
            className={`rounded-2xl border px-2.5 py-1.5 text-[11px] font-semibold transition ${
              captionsOn
                ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200'
                : 'border-white/15 bg-white/5 text-slate-400'
            }`}
          >
            CC {captionsOn ? 'ON' : 'OFF'}
          </button>
          <CanvasStageToolbar
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
            quality={renderQuality}
            onChangeQuality={setRenderQuality}
            canvasContainerRef={stageRef}
          />
        </div>
      </div>

      {/* Main 12-Col Responsive Layout (Mobile: Stage -> 3D -> Controls -> Stages -> Tabs -> Library) */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        {/* MOBILE ONLY: Current Treatment Stage above 3D viewer */}
        <div className="order-1 glass-card rounded-2xl border border-[#1E88FF]/25 p-3 lg:hidden">
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-sky-300">
            <span>
              {activePrecautionShot
                ? `Precaution Clip • ${activePrecautionShot.title}`
                : `Stage ${evaluated.shotIndex + 1} of ${treatment.shots.length} • ${evaluated.shot.title}`}
            </span>
            <span className="rounded-full bg-[#1E88FF]/15 px-2 py-0.5 text-[9px] text-sky-200">
              {treatment.medicine.name}
            </span>
          </div>
          {captionsOn && (
            <p className="mt-1 text-xs leading-snug text-slate-200">{activeCaption}</p>
          )}
        </div>

        {/* LEFT (Desktop) / BOTTOM (Mobile): 25-Treatment Searchable Library */}
        <aside className="order-4 glass-card flex max-h-[280px] flex-col rounded-3xl p-3 lg:order-1 lg:col-span-3 lg:max-h-[660px]">
          <div className="relative mb-2.5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search symptom or medicine..."
              className="w-full rounded-2xl border border-white/15 bg-slate-900/80 py-2 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#1E88FF]"
            />
          </div>

          <div className="mb-2 flex flex-wrap gap-1">
            {(
              [
                ['all', 'All'],
                ['oral', 'Oral'],
                ['inhaler', 'Inhaler'],
                ['injection', 'Injection'],
                ['other', 'Drops / Gel'],
              ] as const
            ).map(([key, lbl]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRouteFilter(key)}
                className={`rounded-lg px-2 py-0.5 text-[10px] font-semibold transition ${
                  routeFilter === key
                    ? 'bg-[#1E88FF] text-white'
                    : 'border border-white/10 bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
            {filteredTreatments.map((t) => {
              const active = t.id === treatment.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectTreatment(t.id)}
                  className={`w-full rounded-2xl border px-3 py-2 text-left transition ${
                    active
                      ? 'border-[#1E88FF] bg-[#1E88FF]/18 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold">{t.title}</span>
                    <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[9px] uppercase text-sky-300">
                      {t.route.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="mt-0.5 truncate text-[10px] text-slate-400">
                    {t.medicine.name}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* CENTER: Dedicated 3D Human Body Viewer */}
        <div className="order-2 lg:order-2 lg:col-span-5">
          <div
            ref={stageRef}
            className={`relative overflow-hidden border border-white/15 bg-[#0b1018] shadow-2xl ${
              isCssFallback
                ? 'fixed inset-0 z-50 h-screen w-screen rounded-none'
                : isFullscreen
                  ? 'h-screen w-screen rounded-none'
                  : 'h-[44svh] min-h-[300px] max-h-[440px] w-full rounded-3xl lg:h-[660px] lg:max-h-none'
            }`}
          >
            {webglSupported ? (
              <ModelErrorBoundary fallbackTitle="Treatment 3D Player Error">
                <TreatScene
                  treatment={treatment}
                  precautionShot={activePrecautionShot}
                  progress={progress}
                  beforeAfterRatio={0}
                  followCamera={followCamera}
                  reducedMotion={reducedMotion}
                  quality={renderQuality}
                />
              </ModelErrorBoundary>
            ) : (
              <WebGLUnavailableCard />
            )}

            {/* Micro-Scale Cell-Level PIP */}
            {!activePrecautionShot && evaluated.micro && (
              <div className="absolute right-3 top-3 z-10 hidden sm:block">
                <MicroIllustrationPip id={evaluated.micro} />
              </div>
            )}

            {/* Live HUD Chips */}
            {evaluated.chips.length > 0 && (
              <div className="pointer-events-none absolute left-3 top-3 z-10 flex flex-wrap gap-1.5">
                {evaluated.chips.map((c) => (
                  <span
                    key={c.label}
                    className="rounded-full border border-white/15 bg-[#060D1F]/85 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md"
                  >
                    {c.label}: <span className="text-sky-300">{c.value}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Complete Treatment Control Panel */}
        <div className="order-3 space-y-2.5 lg:order-3 lg:col-span-4">
          {/* A. Current Treatment Stage (Desktop; Mobile shows this above 3D viewer) */}
          <div className="hidden glass-card rounded-3xl border border-[#1E88FF]/25 p-3.5 lg:block">
            <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-sky-300">
              <span>
                {activePrecautionShot
                  ? `Precaution Clip • ${activePrecautionShot.title}`
                  : `Stage ${evaluated.shotIndex + 1} of ${treatment.shots.length}`}
              </span>
              <span className="rounded-full bg-[#1E88FF]/15 px-2 py-0.5 text-[9px] text-sky-200">
                {treatment.route.replace('_', ' ')}
              </span>
            </div>
            <h2 className="mt-1 text-sm font-bold text-white">
              {activePrecautionShot ? activePrecautionShot.title : evaluated.shot.title}
            </h2>
            {captionsOn && (
              <p className="mt-1 text-xs leading-relaxed text-slate-200">{activeCaption}</p>
            )}
            <div className="mt-2 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[10px] font-medium text-sky-200">
              <span className="text-slate-400">Pathway: </span>
              {treatment.route === 'oral' &&
              (evaluated.shot.id === 'take' || evaluated.shot.id === 'swallow')
                ? 'Mouth → Pharynx → Oesophagus → Stomach'
                : treatment.route === 'oral' &&
                    (evaluated.shot.id === 'dissolve' || evaluated.shot.id === 'absorb')
                  ? 'Dissolution → GI Absorption → Portal & Systemic Circulation'
                  : treatment.pathwayLabels.join(' → ')}
            </div>
          </div>

          {/* C. Playback Controls (compact & touch-friendly) */}
          <div className="glass-card rounded-3xl p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (progress >= 0.99) setProgress(0);
                    setPlaying(!playing);
                  }}
                  className="carepal-gradient-btn flex min-h-[36px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {playing ? 'Pause' : 'Play'}
                </button>
                <button
                  type="button"
                  onClick={() => handleStepStage(-1)}
                  aria-label="Previous stage"
                  title="Previous stage"
                  className="min-h-[36px] rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-slate-300 hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStepStage(1)}
                  aria-label="Next stage"
                  title="Next stage"
                  className="min-h-[36px] rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-slate-300 hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleSkipToEffect}
                  className="flex min-h-[36px] items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-sky-200 hover:bg-white/10"
                >
                  <FastForward className="h-3 w-3" />
                  Effect
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActivePrecautionShot(null);
                    setProgress(0);
                    setPlaying(false);
                  }}
                  aria-label="Replay treatment"
                  title="Reset"
                  className="min-h-[36px] rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-slate-300 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-0.5 rounded-xl border border-white/10 bg-white/5 p-0.5 text-[10px]">
                {([0.5, 0.75, 1, 1.25, 1.5] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSpeed(s)}
                    className={`min-h-[28px] rounded-lg px-2 py-1 font-semibold ${
                      speed === s ? 'bg-[#1E88FF] text-white' : 'text-slate-400'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>

            {/* Scrubber */}
            <input
              type="range"
              aria-label="Treatment timeline scrubber"
              min={0}
              max={1}
              step={0.01}
              value={progress}
              onChange={(e) => {
                setPlaying(false);
                setProgress(Number(e.target.value));
              }}
              className="mt-2.5 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-[#1E88FF]"
            />

            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3 text-[#1E88FF]" />
                {treatmentPhaseLabel} • {Math.round(progress * 100)}%
              </span>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={followCamera}
                  onChange={(e) => setFollowCamera(e.target.checked)}
                  className="accent-[#1E88FF]"
                />
                Follow cam
              </label>
            </div>
          </div>

          {/* B. Treatment Stage Navigation (All 6 Stages) */}
          <div className="glass-card rounded-3xl p-3">
            <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span>Treatment Stages</span>
              <span>{treatment.shots.length} steps</span>
            </div>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-1">
              {treatment.shots.map((shot, idx) => {
                const total = treatment.shots.reduce((a, s) => a + s.durationSec, 0);
                const at =
                  treatment.shots.slice(0, idx).reduce((a, s) => a + s.durationSec, 0) / total;
                const active = !activePrecautionShot && evaluated.shotIndex === idx;
                const completed = !activePrecautionShot && evaluated.shotIndex > idx;
                return (
                  <button
                    key={shot.id}
                    type="button"
                    onClick={() => {
                      setActivePrecautionShot(null);
                      setProgress(at + 0.01);
                      setPlaying(false);
                    }}
                    className={`flex min-h-[34px] w-full items-center gap-2 rounded-xl border px-2.5 py-1 text-left text-xs transition ${
                      active
                        ? 'border-[#1E88FF] bg-[#1E88FF]/20 font-semibold text-white'
                        : completed
                          ? 'border-emerald-400/20 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/15'
                          : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                        active
                          ? 'bg-[#1E88FF] text-white'
                          : completed
                            ? 'bg-emerald-500/30 text-emerald-200'
                            : 'bg-white/10 text-slate-400'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="truncate">{shot.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* D & E. Progress & Info / Do & Don't Tabs (directly below controls & stages) */}
          <div className="glass-card rounded-3xl p-3">
            <div className="mb-2.5 grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-white/5 p-1">
              <button
                type="button"
                onClick={() => {
                  setRightTab('timeline');
                  setActivePrecautionShot(null);
                }}
                className={`min-h-[34px] rounded-xl py-1.5 text-xs font-semibold ${
                  rightTab === 'timeline' ? 'bg-[#1E88FF] text-white' : 'text-slate-400'
                }`}
              >
                Progress &amp; Info
              </button>
              <button
                type="button"
                onClick={() => setRightTab('precautions')}
                className={`min-h-[34px] rounded-xl py-1.5 text-xs font-semibold ${
                  rightTab === 'precautions' ? 'bg-[#1E88FF] text-white' : 'text-slate-400'
                }`}
              >
                Do / Don&apos;t ({treatment.precautions.length})
              </button>
            </div>

            {rightTab === 'timeline' ? (
              <div className="space-y-2.5">
                <div className="h-32 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={treatment.graph}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                      <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                      <YAxis domain={[0, 10]} tick={{ fill: '#94a3b8', fontSize: 10 }} width={24} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#08132B',
                          borderColor: 'rgba(255,255,255,0.15)',
                          borderRadius: '12px',
                          fontSize: '11px',
                        }}
                      />
                      <ReferenceLine x={treatment.graph[Math.min(treatment.graph.length - 1, Math.floor(progress * treatment.graph.length))]?.label} stroke="#38bdf8" />
                      <Area type="monotone" dataKey="symptomScore" name="Symptom Score" stroke="#38bdf8" fill="#1e88ff33" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-2 text-xs text-slate-300">
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-semibold text-white">
                        <Pill className="h-3.5 w-3.5 text-[#1E88FF]" />
                        {treatment.medicine.name} ({treatment.medicine.class})
                      </div>
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] uppercase text-sky-300">
                        {treatment.route.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-300">{treatment.medicine.mechanism}</p>
                    <p className="mt-1 text-[11px] text-sky-200">
                      <Sparkles className="mr-1 inline h-3 w-3" />
                      {treatment.medicine.whatYouFeel}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      Onset {treatment.medicine.onsetMin[0]}–{treatment.medicine.onsetMin[1]} min •
                      Real dissolution &amp; absorption vary by formulation.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {treatment.precautions.map((p) => {
                  const active = activePrecautionShot?.id === p.shot.id;
                  return (
                    <div
                      key={p.id}
                      className={`rounded-2xl border p-3 text-xs ${
                        p.kind === 'do'
                          ? 'border-emerald-400/30 bg-emerald-500/10'
                          : 'border-rose-400/30 bg-rose-500/10'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 font-bold text-white">
                          {p.kind === 'do' ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                          ) : (
                            <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                          )}
                          {p.title}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActivePrecautionShot(p.shot);
                            setProgress(0.05);
                            setPlaying(true);
                          }}
                          className={`flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1 text-[10px] font-semibold ${
                            active
                              ? 'bg-[#1E88FF] text-white'
                              : 'bg-white/15 text-white hover:bg-[#1E88FF]'
                          }`}
                        >
                          <Video className="h-3 w-3" />
                          Show me
                        </button>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-300">{p.summary}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
