import {
  ArrowLeft,
  ChevronRight,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  evaluateMonitorStatus,
  getMonitorHighlights,
  type MonitorVitalId,
  VITAL_MONITOR_CONFIGS,
} from '../../data/vitalsMonitorConfig';
import {
  type AnatomyFocusMode,
  computeDiastolicPressureMetrics,
  computeHeartRateCycleMetrics,
  computeSystolicPressureWave,
  describeVitalPhysiology,
} from '../../utils/anatomyFocusMaterials';
import { useWebGLSupport } from '../../hooks/useWebGLSupport';
import { AnatomyCanvas } from '../../scene/AnatomyCanvas';
import { ZAnatomyBody } from '../../scene/ZAnatomyBody';
import { ModelErrorBoundary, WebGLUnavailableCard } from '../../scenes/WebGLFallback';
import { useAppStore } from '../../stores/useAppStore';
import { useCameraStore } from '../../stores/useCameraStore';

export type VitalsLogCategory =
  | 'blood_pressure'
  | 'blood_sugar'
  | 'heart_rate'
  | 'urine_output';

export type BloodSugarContext = 'fasting' | 'random' | 'post-meal';

export interface SavedVitalReading {
  id: string;
  patientKey: string;
  category: VitalsLogCategory;
  systolic?: number;
  diastolic?: number;
  value?: number;
  unit: string;
  context?: BloodSugarContext;
  notes?: string;
  recordedAt: string;
}

const STORAGE_KEY = 'carepal_vitals_readings_log_v1';

function loadAllReadings(): SavedVitalReading[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SavedVitalReading[]) : [];
  } catch {
    return [];
  }
}

function saveAllReadings(list: SavedVitalReading[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

function formatDate(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function toDatetimeLocalValue(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const FILTER_CHIPS: { id: 'all' | VitalsLogCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'blood_pressure', label: 'Blood Pressure' },
  { id: 'blood_sugar', label: 'Blood Sugar' },
  { id: 'heart_rate', label: 'Heart Rate' },
  { id: 'urine_output', label: 'Urine Output' },
];

const CATEGORY_META: Record<VitalsLogCategory, { label: string; unit: string }> = {
  blood_pressure: { label: 'Blood Pressure', unit: 'mmHg' },
  blood_sugar: { label: 'Blood Sugar', unit: 'mg/dL' },
  heart_rate: { label: 'Heart Rate', unit: 'bpm' },
  urine_output: { label: '24h Urine Output', unit: 'L/day' },
};

interface VitalsDetailViewProps {
  onBack: () => void;
}

export function VitalsDetailView({ onBack }: VitalsDetailViewProps) {
  const webglSupported = useWebGLSupport();
  const {
    profile,
    vitals,
    respiratoryRate,
    assessments,
    activeAssessmentId,
    reducedMotion,
    updateVital,
    setRespiratoryRate,
    updateActiveAssessmentVitals,
  } = useAppStore();
  const activeAssessment = assessments.find((a) => a.id === activeAssessmentId);
  const effectiveSex = activeAssessment?.sex ?? profile.sex;
  const patientKey = activeAssessmentId ?? 'personal-profile';
  const { flyTo, setPreset, resetView } = useCameraStore();

  const [allReadings, setAllReadings] = useState<SavedVitalReading[]>(() =>
    loadAllReadings()
  );
  const [filter, setFilter] = useState<'all' | VitalsLogCategory>('all');

  // Selected vital metric for full-body camera focus (null = Full Body default)
  const [selectedVitalId, setSelectedVitalId] = useState<MonitorVitalId | null>(null);
  const [glucoseContext, setGlucoseContext] = useState<BloodSugarContext>('fasting');
  const [bpFocusScenario, setBpFocusScenario] = useState<'immediate' | 'long_term'>('immediate');

  // Live preview values (never creates history records on drag)
  const [previewValues, setPreviewValues] = useState<Record<MonitorVitalId, number>>(() => ({
    systolicBp: vitals.systolicBp ?? 120,
    diastolicBp: vitals.diastolicBp ?? 80,
    heartRate: vitals.heartRate ?? 76,
    spo2: vitals.spo2 ?? 98,
    respiratoryRate: respiratoryRate ?? 16,
    bodyTemp: vitals.bodyTemp ?? 36.8,
    bloodGlucose: vitals.bloodSugar ?? 98,
    painScore: activeAssessment?.vitals.painScore ?? 0,
    urineOutput: 1.5,
  }));

  // Log Reading modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [formCategory, setFormCategory] = useState<VitalsLogCategory>('blood_pressure');
  const [systolicInput, setSystolicInput] = useState('');
  const [diastolicInput, setDiastolicInput] = useState('');
  const [valueInput, setValueInput] = useState('');
  const [sugarContext, setSugarContext] = useState<BloodSugarContext>('fasting');
  const [recordedAtInput, setRecordedAtInput] = useState(() => toDatetimeLocalValue());
  const [notesInput, setNotesInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const patientReadings = useMemo(
    () =>
      allReadings
        .filter((r) => r.patientKey === patientKey && r.category in CATEGORY_META)
        .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()),
    [allReadings, patientKey]
  );

  const filteredHistory = useMemo(
    () =>
      filter === 'all'
        ? patientReadings
        : patientReadings.filter((r) => r.category === filter),
    [patientReadings, filter]
  );

  const { highlightMeshes, meshOverrides } = useMemo(
    () => getMonitorHighlights(selectedVitalId, previewValues, effectiveSex),
    [selectedVitalId, previewValues, effectiveSex]
  );

  const handleSelectVital = (id: MonitorVitalId) => {
    setSelectedVitalId(id);
    const cfg = VITAL_MONITOR_CONFIGS.find((c) => c.id === id);
    if (cfg) {
      flyTo(cfg.cameraPos, cfg.cameraTarget);
    }
  };

  const handleSliderChange = (id: MonitorVitalId, nextVal: number) => {
    setPreviewValues((prev) => ({ ...prev, [id]: nextVal }));
    if (id !== selectedVitalId) {
      handleSelectVital(id);
    }
    // Live 3D physiological sync (preview only; does not write to Reading History)
    if (id === 'systolicBp') updateVital('systolicBp', nextVal);
    else if (id === 'diastolicBp') updateVital('diastolicBp', nextVal);
    else if (id === 'heartRate') updateVital('heartRate', nextVal);
    else if (id === 'spo2') updateVital('spo2', nextVal);
    else if (id === 'bodyTemp') updateVital('bodyTemp', nextVal);
    else if (id === 'bloodGlucose') updateVital('bloodSugar', nextVal);
    else if (id === 'respiratoryRate') setRespiratoryRate(nextVal);
  };

  const handleFullBody = () => {
    setSelectedVitalId(null);
    resetView();
  };

  const openLogModal = (cat: VitalsLogCategory = 'blood_pressure') => {
    setFormCategory(cat);
    setSystolicInput(String(previewValues.systolicBp));
    setDiastolicInput(String(previewValues.diastolicBp));
    setValueInput(
      cat === 'blood_sugar'
        ? String(previewValues.bloodGlucose)
        : cat === 'heart_rate'
          ? String(previewValues.heartRate)
          : String(previewValues.urineOutput)
    );
    setSugarContext(glucoseContext);
    setRecordedAtInput(toDatetimeLocalValue());
    setNotesInput('');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsedDate = new Date(recordedAtInput);
    const isoDate = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    let newReading: SavedVitalReading;

    if (formCategory === 'blood_pressure') {
      const sys = Number(systolicInput);
      const dia = Number(diastolicInput);
      if (!systolicInput.trim() || !diastolicInput.trim() || Number.isNaN(sys) || Number.isNaN(dia)) {
        setFormError('Enter both systolic and diastolic values.');
        return;
      }
      if (sys < 50 || sys > 260 || dia < 30 || dia > 160) {
        setFormError('Enter realistic values (systolic 50–260, diastolic 30–160 mmHg).');
        return;
      }
      newReading = {
        id: `vr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        patientKey,
        category: 'blood_pressure',
        systolic: Math.round(sys),
        diastolic: Math.round(dia),
        unit: 'mmHg',
        notes: notesInput.trim() || undefined,
        recordedAt: isoDate,
      };
      setPreviewValues((p) => ({
        ...p,
        systolicBp: Math.round(sys),
        diastolicBp: Math.round(dia),
      }));
      updateVital('systolicBp', Math.round(sys));
      updateVital('diastolicBp', Math.round(dia));
      if (activeAssessmentId) {
        updateActiveAssessmentVitals({
          systolicBp: Math.round(sys),
          diastolicBp: Math.round(dia),
        });
      }
    } else if (formCategory === 'blood_sugar') {
      const val = Number(valueInput);
      if (!valueInput.trim() || Number.isNaN(val) || val < 20 || val > 600) {
        setFormError('Enter a valid blood sugar value (20–600 mg/dL).');
        return;
      }
      newReading = {
        id: `vr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        patientKey,
        category: 'blood_sugar',
        value: Math.round(val),
        unit: 'mg/dL',
        context: sugarContext,
        notes: notesInput.trim() || undefined,
        recordedAt: isoDate,
      };
      setPreviewValues((p) => ({ ...p, bloodGlucose: Math.round(val) }));
      setGlucoseContext(sugarContext);
      updateVital('bloodSugar', Math.round(val));
      if (activeAssessmentId) {
        updateActiveAssessmentVitals({ bloodGlucose: Math.round(val) });
      }
    } else if (formCategory === 'heart_rate') {
      const val = Number(valueInput);
      if (!valueInput.trim() || Number.isNaN(val) || val < 25 || val > 240) {
        setFormError('Enter a valid heart rate (25–240 bpm).');
        return;
      }
      newReading = {
        id: `vr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        patientKey,
        category: 'heart_rate',
        value: Math.round(val),
        unit: 'bpm',
        notes: notesInput.trim() || undefined,
        recordedAt: isoDate,
      };
      setPreviewValues((p) => ({ ...p, heartRate: Math.round(val) }));
      updateVital('heartRate', Math.round(val));
      if (activeAssessmentId) {
        updateActiveAssessmentVitals({ heartRate: Math.round(val) });
      }
    } else {
      const val = Number(valueInput);
      if (!valueInput.trim() || Number.isNaN(val) || val < 0.1 || val > 10) {
        setFormError('Enter a valid 24h urine output (0.1–10 L/day).');
        return;
      }
      newReading = {
        id: `vr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        patientKey,
        category: 'urine_output',
        value: Math.round(val * 100) / 100,
        unit: 'L/day',
        notes: notesInput.trim() || undefined,
        recordedAt: isoDate,
      };
      setPreviewValues((p) => ({
        ...p,
        urineOutput: Math.round(val * 100) / 100,
      }));
    }

    const updated = [newReading, ...allReadings];
    setAllReadings(updated);
    saveAllReadings(updated);
    setModalOpen(false);
  };

  const activeCfg = selectedVitalId
    ? VITAL_MONITOR_CONFIGS.find((c) => c.id === selectedVitalId) ?? null
    : null;
  const focusMode: AnatomyFocusMode =
    selectedVitalId === 'systolicBp'
      ? 'CARDIOVASCULAR_FOCUS'
      : selectedVitalId === 'diastolicBp'
        ? 'DIASTOLIC_BP_FOCUS'
        : selectedVitalId === 'heartRate'
          ? 'HEART_RATE_FOCUS'
          : selectedVitalId === 'spo2'
            ? 'SPO2_FOCUS'
            : selectedVitalId === 'respiratoryRate'
              ? 'RESPIRATORY_RATE_FOCUS'
              : selectedVitalId === 'bodyTemp'
                ? 'TEMPERATURE_FOCUS'
                : selectedVitalId === 'bloodGlucose'
                  ? 'GLUCOSE_FOCUS'
                  : selectedVitalId === 'painScore'
                    ? 'PAIN_FOCUS'
                    : selectedVitalId === 'urineOutput'
                      ? 'URINE_OUTPUT_FOCUS'
                      : 'none';
  const bpWave = useMemo(
    () => computeSystolicPressureWave(previewValues.systolicBp, previewValues.diastolicBp),
    [previewValues.systolicBp, previewValues.diastolicBp]
  );
  const dbpMetrics = useMemo(
    () => computeDiastolicPressureMetrics(previewValues.systolicBp, previewValues.diastolicBp),
    [previewValues.systolicBp, previewValues.diastolicBp]
  );
  const bpWavePath = useMemo(() => {
    const peakY = 34 - Math.round(dbpMetrics.systolicPeakLevel * 26);
    const troughY = 34 - Math.round(dbpMetrics.diastolicTroughLevel * 22);
    const notchY = Math.round((peakY + troughY) * 0.52);
    return `M0,${troughY} L18,${troughY} L28,${peakY} L40,${notchY} L48,${Math.max(peakY + 2, notchY - 4)} L64,${troughY} L92,${troughY} L102,${peakY} L114,${notchY} L122,${Math.max(peakY + 2, notchY - 4)} L138,${troughY} L166,${troughY} L176,${peakY} L188,${notchY} L196,${Math.max(peakY + 2, notchY - 4)} L212,${troughY} L220,${troughY}`;
  }, [dbpMetrics.systolicPeakLevel, dbpMetrics.diastolicTroughLevel]);

  return (
    <div className="min-h-dvh overflow-x-clip bg-[#070E1F] text-white">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#070E1F]/95 px-3 py-3 pt-[max(0.75rem,env(safe-area-inset-top,0px))] backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-[1520px] items-center justify-between gap-2 sm:gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Health Categories"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg font-bold tracking-tight text-white">Vitals</h1>
              <p className="truncate text-[11px] text-slate-400">
                Select any vital to focus the full-body model • Preview mode
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openLogModal('blood_pressure')}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#1E88FF] px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-500 sm:px-3.5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Log Reading</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1520px] space-y-6 px-3 pb-28 pt-4 sm:px-6">
        {/* Two-Panel Full-Body Vitals Workspace (40% Controls / 60% One Full Body) */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(340px,40%)_1fr] lg:items-start">
          {/* LEFT PANEL: All 9 Patient Vitals with Sliders, Min/Max & Reference Ranges */}
          <section className="space-y-2.5" aria-label="Patient vital controls">
            {VITAL_MONITOR_CONFIGS.map((cfg) => {
              const value = previewValues[cfg.id];
              const status = evaluateMonitorStatus(value, cfg);
              const isSelected = selectedVitalId === cfg.id;

              return (
                <div
                  key={cfg.id}
                  onClick={() => handleSelectVital(cfg.id)}
                  className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                    isSelected
                      ? 'border-[#1E88FF] bg-[#132240]'
                      : 'border-white/10 bg-[#101A2E] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-white">{cfg.label}</div>
                      <div className="text-[10px] text-slate-400">
                        Input: {cfg.sliderMin}–{cfg.sliderMax} {cfg.unit} • Ref:{' '}
                        {cfg.refMin}–{cfg.refMax} {cfg.unit}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-baseline justify-end gap-1">
                        <span className="text-xl font-bold text-white">{value}</span>
                        <span className="text-[11px] text-slate-400">{cfg.unit}</span>
                      </div>
                      <span
                        className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${status.badgeClass}`}
                      >
                        {status.label}
                      </span>
                    </div>
                  </div>

                  <input
                    type="range"
                    aria-label={`${cfg.label} slider`}
                    min={cfg.sliderMin}
                    max={cfg.sliderMax}
                    step={cfg.step}
                    value={value}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => handleSliderChange(cfg.id, Number(e.target.value))}
                    className="mt-2.5 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-[#1E88FF]"
                  />

                  <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-slate-400">
                    <span>{cfg.note}</span>
                    {cfg.id === 'bloodGlucose' && (
                      <select
                        value={glucoseContext}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setGlucoseContext(e.target.value as BloodSugarContext)}
                        className="rounded-lg border border-white/15 bg-[#070E1F] px-2 py-0.5 text-[10px] text-slate-200 outline-none"
                      >
                        <option value="fasting">Fasting</option>
                        <option value="random">Random</option>
                        <option value="post-meal">Post-meal</option>
                      </select>
                    )}
                  </div>

                  {isSelected && (cfg.id === 'systolicBp' || cfg.id === 'diastolicBp') && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="mt-2.5 space-y-2 rounded-xl border border-white/10 bg-[#070E1F]/90 p-2.5 text-[11px]"
                    >
                      <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/10 bg-[#0B1324] p-0.5">
                        {([
                          { id: 'immediate', label: 'Immediate Response' },
                          { id: 'long_term', label: 'Long-Term Effects' },
                        ] as const).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setBpFocusScenario(tab.id)}
                            className={`rounded-md px-2 py-1 text-[10px] font-semibold transition ${
                              bpFocusScenario === tab.id
                                ? 'bg-[#1E88FF] text-white'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          {cfg.id === 'systolicBp' ? (
                            <>
                              <div className="text-[10px] text-slate-400">
                                Afterload: <span className="font-semibold text-white">{bpWave.afterloadLabel}</span> • PP{' '}
                                {bpWave.pulsePressure} mmHg
                              </div>
                              <div className="text-[10px] text-slate-400">
                                Peak wave: {bpWave.peakAmplitude.toFixed(2)}× (HR independent)
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="text-[10px] text-slate-400">
                                SVR: <span className="font-semibold text-white">{dbpMetrics.svrLabel}</span> • PP{' '}
                                {dbpMetrics.pulsePressure} mmHg
                              </div>
                              <div className="text-[10px] text-slate-400">
                                Coronary perfusion (diastole):{' '}
                                <span className="font-semibold text-white">
                                  {dbpMetrics.coronaryPerfusionLabel}
                                </span>
                              </div>
                            </>
                          )}
                        </div>
                        <svg width="110" height="34" viewBox="0 0 220 40" aria-label="Arterial pressure waveform">
                          <path
                            d={bpWavePath}
                            fill="none"
                            stroke={cfg.id === 'systolicBp' ? bpWave.accentColor : dbpMetrics.accentColor}
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                      {cfg.id === 'diastolicBp' && (
                        <div className="space-y-1">
                          <div className="flex justify-between text-[9px] text-slate-400">
                            <span>Coronary Perfusion Indicator (Educational)</span>
                            <span>{Math.round(dbpMetrics.coronaryPerfusionLevel * 100)}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${Math.round(dbpMetrics.coronaryPerfusionLevel * 100)}%`,
                                backgroundColor: dbpMetrics.accentColor,
                              }}
                            />
                          </div>
                        </div>
                      )}
                      <p className="text-[10px] leading-relaxed text-slate-300">
                        {bpFocusScenario === 'immediate'
                          ? cfg.id === 'systolicBp'
                            ? bpWave.guidance
                            : dbpMetrics.guidance
                          : 'Long-term educational scenario only: sustained uncontrolled hypertension can promote left ventricular hypertrophy, arterial wall remodeling, renal small-vessel injury, and cerebrovascular risk. A single reading does not cause instant structural damage.'}
                      </p>
                      <div className="flex flex-wrap gap-2 text-[9px] text-slate-400">
                        <span>● Heart/Aorta: 100%</span>
                        <span>● Pulmonary: 82%</span>
                        <span>● Lungs: 20%</span>
                        <span>● Ribs/Sternum: 4%</span>
                        <span>● Skin: 3%</span>
                      </div>
                    </div>
                  )}

                  {isSelected && cfg.id === 'heartRate' && (() => {
                    const hr = computeHeartRateCycleMetrics(value);
                    return (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="mt-2.5 space-y-2 rounded-xl border border-white/10 bg-[#070E1F]/90 p-2.5 text-[10px]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="font-semibold text-white">{hr.statusLabel}</div>
                            <div className="text-slate-400">
                              Cycle: {hr.cycleDurationSec}s ({hr.cycleDurationMs} ms)
                            </div>
                          </div>
                          <svg width="105" height="28" viewBox="0 0 210 36" aria-label="Heartbeat ECG waveform">
                            <path
                              d="M0,22 L20,22 L26,18 L32,22 L42,22 L46,26 L52,4 L58,31 L64,22 L76,22 L84,15 L92,22 L120,22 L126,18 L132,22 L142,22 L146,26 L152,4 L158,31 L164,22 L176,22 L184,15 L192,22 L210,22"
                              fill="none"
                              stroke={status.colorHex}
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[9px] text-slate-400">
                            <span>Ventricular Filling Time (Educational)</span>
                            <span>{hr.fillingTimePct}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{ width: `${hr.fillingTimePct}%`, backgroundColor: '#38BDF8' }}
                            />
                          </div>
                          <div className="flex justify-between text-[9px] text-slate-400">
                            <span>Myocardial O₂ Demand (Educational)</span>
                            <span>{hr.myocardialDemandPct}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{ width: `${hr.myocardialDemandPct}%`, backgroundColor: status.colorHex }}
                            />
                          </div>
                        </div>
                        <p className="leading-relaxed text-slate-300">
                          Higher heart rate shortens diastolic filling time and does not always increase cardiac output. Recorded BP and SpO₂ remain unchanged.
                        </p>
                      </div>
                    );
                  })()}

                  {isSelected &&
                    cfg.id !== 'systolicBp' &&
                    cfg.id !== 'diastolicBp' &&
                    cfg.id !== 'heartRate' &&
                    (() => {
                      const phys = describeVitalPhysiology(
                        focusMode,
                        value,
                        cfg.id === 'bloodGlucose' ? glucoseContext : undefined
                      );
                      if (!phys) return null;
                      return (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="mt-2.5 space-y-1.5 rounded-xl border border-white/10 bg-[#070E1F]/90 p-2.5 text-[10px]"
                        >
                          <div className="font-semibold text-white">{phys.headline}</div>
                          <div className="flex justify-between text-[9px] text-slate-400">
                            <span>{phys.indicatorLabel}</span>
                            <span>{phys.indicatorPct}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${phys.indicatorPct}%`,
                                backgroundColor: status.colorHex,
                              }}
                            />
                          </div>
                          <p className="leading-relaxed text-slate-300">{phys.detail}</p>
                        </div>
                      );
                    })()}
                </div>
              );
            })}
          </section>

          {/* RIGHT PANEL: EXACTLY ONE Complete Full-Body 3D Human Anatomy Viewer */}
          <section
            aria-label="Full-body 3D anatomy viewer"
            className="relative h-[460px] w-full overflow-hidden rounded-3xl border border-white/10 bg-[#0B1018] shadow-2xl lg:sticky lg:top-[76px] lg:h-[calc(100vh-120px)] lg:min-h-[560px]"
          >
            {webglSupported ? (
              <ModelErrorBoundary fallbackTitle="3D Full-Body Vitals Viewer Error">
                <AnatomyCanvas
                  fitDependency={`vitals-full-${effectiveSex}`}
                  reducedMotion={reducedMotion}
                  anatomicalSex={effectiveSex}
                >
                  <ZAnatomyBody
                    forceFullBody
                    focusMode={focusMode}
                    highlightMeshes={highlightMeshes}
                    meshOverrides={meshOverrides}
                    anatomicalSex={effectiveSex}
                  />
                </AnatomyCanvas>
              </ModelErrorBoundary>
            ) : (
              <WebGLUnavailableCard />
            )}

            {/* Top-left subtle indicator */}
            <div className="pointer-events-none absolute left-3 top-3 z-10 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full border border-white/15 bg-[#070E1F]/85 px-2.5 py-1 text-[10px] font-semibold text-slate-200 backdrop-blur-md">
                {effectiveSex === 'female' ? 'Female Reference' : 'Male Reference'}
              </span>
              {activeCfg && (
                <span className="rounded-full border border-[#1E88FF]/40 bg-[#1E88FF]/20 px-2.5 py-1 text-[10px] font-semibold text-sky-200 backdrop-blur-md">
                  Focused: {activeCfg.label}
                </span>
              )}
            </div>

            {/* Essential Camera Controls */}
            <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/15 bg-[#060D1F]/85 px-3 py-2 backdrop-blur-md">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPreset('front')}
                  className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1E88FF]"
                >
                  Front
                </button>
                <button
                  type="button"
                  onClick={() => setPreset('back')}
                  className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1E88FF]"
                >
                  Back
                </button>
              </div>
              <button
                type="button"
                onClick={handleFullBody}
                className="inline-flex items-center gap-1 rounded-lg bg-[#1E88FF] px-3 py-1 text-[11px] font-semibold text-white hover:bg-sky-500"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Full Body</span>
              </button>
            </div>
          </section>
        </div>

        {/* Reading History */}
        <section className="mx-auto max-w-4xl space-y-3 pt-2">
          <h3 className="text-lg font-bold text-white">Reading History</h3>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {FILTER_CHIPS.map((chip) => {
              const active = filter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setFilter(chip.id)}
                  className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border-[#1E88FF] bg-[#1E88FF] text-white'
                      : 'border-white/10 bg-[#101A2E] text-slate-300 hover:border-white/25'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          {filteredHistory.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-[#101A2E] px-5 py-8 text-center text-sm text-slate-400">
              No previous readings recorded.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredHistory.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#101A2E] px-4 py-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-white">
                        {CATEGORY_META[item.category].label}
                      </span>
                      {item.context && (
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium capitalize text-amber-300">
                          {item.context}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-400">
                      {formatDate(item.recordedAt)}
                    </div>
                    {item.notes && (
                      <div className="mt-1 text-xs text-slate-300">{item.notes}</div>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="text-base font-bold text-white">
                      {item.category === 'blood_pressure'
                        ? `${item.systolic}/${item.diastolic}`
                        : item.value}
                    </span>
                    <span className="text-xs text-slate-400">{item.unit}</span>
                    <ChevronRight className="h-4 w-4 text-slate-600" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Disclaimers */}
        <footer className="mx-auto max-w-4xl space-y-1.5 rounded-2xl border border-white/10 bg-[#0D1628] px-4 py-3.5 text-xs text-slate-400">
          <p>
            These are saved records, not a diagnosis. Discuss your readings with your care team.
          </p>
          <p className="text-[11px] text-slate-500">
            Educational simulation, not medical advice. Slider previews do not overwrite saved readings until you click Save Reading.
          </p>
        </footer>
      </main>

      {/* Log Reading Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vitals-log-modal-title"
        >
          <form
            onSubmit={handleSave}
            className="w-full max-w-md space-y-4 rounded-t-3xl border border-white/15 bg-[#0C1528] p-5 text-white shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-center justify-between">
              <h3 id="vitals-log-modal-title" className="text-base font-bold">
                Log Reading
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Cancel"
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Measurement
              </label>
              <select
                value={formCategory}
                onChange={(e) => {
                  setFormCategory(e.target.value as VitalsLogCategory);
                  setFormError(null);
                }}
                className="w-full rounded-xl border border-white/15 bg-[#070E1F] px-3 py-2 text-sm text-white outline-none focus:border-[#1E88FF]"
              >
                <option value="blood_pressure">Blood Pressure (mmHg)</option>
                <option value="blood_sugar">Blood Sugar (mg/dL)</option>
                <option value="heart_rate">Heart Rate (bpm)</option>
                <option value="urine_output">24h Urine Output (L/day)</option>
              </select>
            </div>

            {formCategory === 'blood_pressure' ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Systolic (mmHg)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={systolicInput}
                    onChange={(e) => setSystolicInput(e.target.value)}
                    placeholder="e.g. 120"
                    className="w-full rounded-xl border border-white/15 bg-[#070E1F] px-3 py-2 text-sm text-white outline-none focus:border-[#1E88FF]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Diastolic (mmHg)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={diastolicInput}
                    onChange={(e) => setDiastolicInput(e.target.value)}
                    placeholder="e.g. 80"
                    className="w-full rounded-xl border border-white/15 bg-[#070E1F] px-3 py-2 text-sm text-white outline-none focus:border-[#1E88FF]"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Value ({CATEGORY_META[formCategory].unit})
                </label>
                <input
                  type="number"
                  step={formCategory === 'urine_output' ? '0.1' : '1'}
                  inputMode="decimal"
                  value={valueInput}
                  onChange={(e) => setValueInput(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#070E1F] px-3 py-2 text-sm text-white outline-none focus:border-[#1E88FF]"
                />
              </div>
            )}

            {formCategory === 'blood_sugar' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Context
                </label>
                <select
                  value={sugarContext}
                  onChange={(e) => setSugarContext(e.target.value as BloodSugarContext)}
                  className="w-full rounded-xl border border-white/15 bg-[#070E1F] px-3 py-2 text-sm text-white outline-none focus:border-[#1E88FF]"
                >
                  <option value="fasting">Fasting</option>
                  <option value="random">Random</option>
                  <option value="post-meal">Post-meal</option>
                </select>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Date &amp; Time
              </label>
              <input
                type="datetime-local"
                value={recordedAtInput}
                onChange={(e) => setRecordedAtInput(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#070E1F] px-3 py-2 text-sm text-white outline-none focus:border-[#1E88FF]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Notes (optional)
              </label>
              <textarea
                rows={2}
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder="Optional note for your care team..."
                className="w-full rounded-xl border border-white/15 bg-[#070E1F] px-3 py-2 text-sm text-white outline-none focus:border-[#1E88FF]"
              />
            </div>

            {formError && (
              <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {formError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1E88FF] px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500"
              >
                Save Reading
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
