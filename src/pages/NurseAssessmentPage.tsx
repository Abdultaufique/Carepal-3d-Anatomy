import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  History,
  Layers,
  PlusCircle,
  RotateCcw,
  Save,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnatomySidebar } from '../components/AnatomySidebar';
import { ControlBar } from '../components/ControlBar';
import { OrganDetailViewer } from '../components/anatomy/OrganDetailViewer';
import { CanvasStageToolbar } from '../components/ui/CanvasStageToolbar';
import { useBodyMorph } from '../hooks/useBodyMorph';
import { useFullscreen } from '../hooks/useFullscreen';
import { useWebGLSupport } from '../hooks/useWebGLSupport';
import { AnatomyCanvas } from '../scene/AnatomyCanvas';
import { HeightMeasurementGuide } from '../scene/HeightMeasurementGuide';
import { ZAnatomyBody } from '../scene/ZAnatomyBody';
import { ModelErrorBoundary, WebGLUnavailableCard } from '../scenes/WebGLFallback';
import {
  createAssessmentRecord,
  createPatientRecord,
  type DbPatientRecord,
  getPatientDetail,
} from '../services/patientRecordsService';
import { useAppStore } from '../stores/useAppStore';
import { useCameraStore } from '../stores/useCameraStore';
import { useExplorerStore } from '../stores/useExplorerStore';
import type { PatientSex } from '../types';
import type {
  AssessmentVitals,
  GlucoseContext,
  PainRegion,
  PatientAssessment,
  VitalFocusKey,
} from '../types/assessment';
import {
  computeBmi,
  evaluateAssessmentVital,
  validateAnthropometricPlausibility,
  validateAssessmentInput,
} from '../utils/assessmentEvaluator';
import {
  applyAnatomyConfigToStores,
  captureCurrentAnatomyConfig,
  parseAnatomyConfig,
} from '../utils/patientAnatomyConfig';
import type { EvaluatedMeshOverride } from '../utils/treatmentEngine';

const EMPTY_VITALS: AssessmentVitals = {
  systolicBp: null,
  diastolicBp: null,
  heartRate: null,
  spo2: null,
  respiratoryRate: null,
  bodyTemp: null,
  bloodGlucose: null,
  glucoseContext: 'fasting',
  painScore: null,
  painRegion: 'none',
};

const VITAL_FOCUS_META: Record<
  VitalFocusKey,
  {
    label: string;
    meshes: string[];
    focusTarget: [number, number, number];
    focusCam: [number, number, number];
    structures: string;
  }
> = {
  heartRate: {
    label: 'Heart Rate',
    meshes: ['Left ventricle', 'Right ventricle', 'Left atrium', 'Right atrium'],
    focusTarget: [0.01, 1.3, 0.03],
    focusCam: [0.22, 1.34, 0.56],
    structures: 'Left & Right Ventricles, Left & Right Atria',
  },
  bloodPressure: {
    label: 'Blood Pressure',
    meshes: ['Left ventricle', 'Ascending aorta', 'Thoracic aorta', 'Abdominal aorta'],
    focusTarget: [0.0, 1.28, 0.02],
    focusCam: [0.26, 1.32, 0.72],
    structures: 'Left Ventricle, Ascending / Thoracic / Abdominal Aorta (Arterial System)',
  },
  spo2: {
    label: 'Blood Oxygen (SpO2)',
    meshes: [
      'Superior lobe of right lung',
      'Middle lobe of right lung',
      'Inferior lobe of right lung',
      'Superior lobe of left lung',
      'Inferior lobe of left lung',
      'Trachea',
    ],
    focusTarget: [0.0, 1.32, 0.02],
    focusCam: [0.28, 1.36, 0.78],
    structures: 'Right & Left Lung Lobes, Trachea & Alveolar-Capillary Interface',
  },
  respiratoryRate: {
    label: 'Respiratory Rate',
    meshes: [
      'Superior lobe of right lung',
      'Inferior lobe of right lung',
      'Superior lobe of left lung',
      'Inferior lobe of left lung',
      'Trachea',
    ],
    focusTarget: [0.0, 1.32, 0.02],
    focusCam: [0.28, 1.36, 0.78],
    structures: 'Right & Left Lungs, Trachea, Thoracic Cage Expansion',
  },
  bodyTemp: {
    label: 'Body Temperature',
    meshes: [],
    focusTarget: [0, 1.0, 0],
    focusCam: [0.42, 1.05, 2.35],
    structures: 'External Cutaneous Thermoregulation Surface',
  },
  bloodGlucose: {
    label: 'Blood Glucose',
    meshes: ['Pancreas', 'Liver'],
    focusTarget: [-0.02, 1.14, 0.03],
    focusCam: [0.24, 1.18, 0.64],
    structures: 'Pancreas (Insulin Signaling) & Liver (Glycogen Storage/Release)',
  },
  painScore: {
    label: 'Pain Score',
    meshes: [],
    focusTarget: [0, 1.1, 0],
    focusCam: [0.42, 1.05, 2.35],
    structures: 'User-Reported Subjective Pain Region',
  },
};

const PAIN_REGION_MESHES: Record<PainRegion, string[]> = {
  none: [],
  head: ['Frontal bone', 'Mandible'],
  chest: ['Left ventricle', 'Superior lobe of right lung', 'Superior lobe of left lung'],
  abdomen: ['Stomach', 'Liver', 'Pancreas', 'Jejunum'],
  pelvis: ['Urinary bladder', 'Sacrum'],
  legs: ['Femur.r', 'Femur.l', 'Tibia.r', 'Tibia.l'],
};

function parseNullableNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : Number.NaN;
}

export function NurseAssessmentPage() {
  const {
    assessments,
    activeAssessmentId,
    activeDbPatientId,
    setActiveDbPatientId,
    saveAssessment,
    selectAssessment,
    updateActiveAssessmentVitals,
    clearActiveAssessment,
    reducedMotion,
    setSelectedVitalKey,
    setDraftPatientPreview,
    setBodyMeasurementsReturnToNurse,
    setActiveInsightsCategory,
    setActiveTab,
  } = useAppStore();

  const [linkedDbPatient, setLinkedDbPatient] = useState<DbPatientRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  const activeSaved = useMemo(
    () => assessments.find((a) => a.id === activeAssessmentId) ?? null,
    [assessments, activeAssessmentId]
  );

  const [draftId, setDraftId] = useState<string>(() => activeSaved?.id ?? `assess-${Date.now()}`);
  const [patientName, setPatientName] = useState<string>(activeSaved?.patientName ?? '');
  const [ageStr, setAgeStr] = useState<string>(activeSaved ? String(activeSaved.age) : '55');
  const [sex, setSex] = useState<PatientSex>(activeSaved?.sex ?? 'male');
  const [heightStr, setHeightStr] = useState<string>(
    activeSaved ? String(activeSaved.heightCm) : '170'
  );
  const [weightStr, setWeightStr] = useState<string>(
    activeSaved ? String(activeSaved.weightKg) : '70'
  );
  const [operatorId, setOperatorId] = useState<string>(activeSaved?.operatorId ?? 'RN-01');
  const [clinicalNotes, setClinicalNotes] = useState<string>(activeSaved?.clinicalNotes ?? '');

  const [vitals, setVitals] = useState<AssessmentVitals>(
    activeSaved?.vitals ?? { ...EMPTY_VITALS, heartRate: 76, systolicBp: 120, diastolicBp: 78, spo2: 98, respiratoryRate: 16, bodyTemp: 36.8 }
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [focusedVital, setFocusedVital] = useState<VitalFocusKey>('heartRate');

  useEffect(() => {
    if (!activeDbPatientId) {
      return;
    }
    let active = true;
    void getPatientDetail(activeDbPatientId)
      .then(({ patient, assessments: dbAssess }) => {
        if (!active) return;
        setLinkedDbPatient(patient);
        setPatientName(patient.full_name);
        if (patient.age_at_registration !== null) setAgeStr(String(patient.age_at_registration));
        setSex(patient.anatomical_reference);
        if (dbAssess[0]) {
          setHeightStr(String(dbAssess[0].height_cm));
          setWeightStr(String(dbAssess[0].weight_kg));
          const parsedCfg = parseAnatomyConfig(dbAssess[0].anatomy_config_json);
          if (parsedCfg) {
            applyAnatomyConfigToStores(parsedCfg);
          }
        }
      })
      .catch((err) => {
        if (active) setDbError(err instanceof Error ? err.message : 'Failed to load patient.');
      });
    return () => {
      active = false;
    };
  }, [activeDbPatientId]);

  const {
    renderQuality,
    setRenderQuality,
    fatLayerVisible,
    toggleFatLayer,
    activeLayerPreset,
    setLayerPreset,
    selectedOrganMesh,
    selectedOrganSystem,
    selectOrganMesh,
    isolateOrgan,
    setIsolateOrgan,
    resetExplorer,
  } = useExplorerStore();

  const { flyTo, setPreset, resetView } = useCameraStore();

  const stageRef = useRef<HTMLDivElement>(null);
  const { isFullscreen, isCssFallback, toggleFullscreen } = useFullscreen(stageRef);
  const webglSupported = useWebGLSupport();

  const [layersOpen, setLayersOpen] = useState(false);

  // Restore saved anatomyConfig on mount / refresh if activeSaved has one
  const restoredForIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (activeSaved?.id && activeSaved.anatomyConfig && restoredForIdRef.current !== activeSaved.id) {
      restoredForIdRef.current = activeSaved.id;
      applyAnatomyConfigToStores(activeSaved.anatomyConfig);
    }
  }, [activeSaved]);

  const ageNum = Number(ageStr) || 0;
  const heightNum = Number(heightStr) || 170;
  const weightNum = Number(weightStr) || 70;
  const derivedBmi = useMemo(() => computeBmi(heightNum, weightNum), [heightNum, weightNum]);

  useEffect(() => {
    setDraftPatientPreview({
      patientName,
      age: ageNum,
      sex: sex === 'female' ? 'female' : 'male',
      heightCm: heightNum,
      weightKg: weightNum,
      waistCm: vitals.waistCm ?? null,
      hipCm: vitals.hipCm ?? null,
      chestCm: vitals.chestCm ?? null,
    });
  }, [
    patientName,
    ageNum,
    sex,
    heightNum,
    weightNum,
    vitals.waistCm,
    vitals.hipCm,
    vitals.chestCm,
    setDraftPatientPreview,
  ]);
  const plausibility = useMemo(
    () =>
      validateAnthropometricPlausibility({
        age: ageNum,
        heightCm: heightNum,
        weightKg: weightNum,
      }),
    [ageNum, heightNum, weightNum]
  );

  const isAdult = Number.isFinite(ageNum) && ageNum >= 18;
  const validWaist =
    vitals.waistCm !== null &&
    vitals.waistCm !== undefined &&
    vitals.waistCm >= (isAdult ? 50 : 40) &&
    vitals.waistCm <= (isAdult ? 200 : 160)
      ? vitals.waistCm
      : null;
  const validHip =
    vitals.hipCm !== null &&
    vitals.hipCm !== undefined &&
    vitals.hipCm >= (isAdult ? 65 : 45) &&
    vitals.hipCm <= (isAdult ? 200 : 170)
      ? vitals.hipCm
      : null;
  const validChest =
    vitals.chestCm !== null &&
    vitals.chestCm !== undefined &&
    vitals.chestCm >= (isAdult ? 60 : 45) &&
    vitals.chestCm <= (isAdult ? 200 : 160)
      ? vitals.chestCm
      : null;

  const bodyMorph = useBodyMorph({
    heightCm: heightNum,
    weightKg: weightNum,
    sex,
    ageYears: ageNum,
    waistCm: validWaist,
    hipCm: validHip,
    chestCm: validChest,
  });
  const appliedAvatarScale = bodyMorph.heightScale;

  const liveAssessmentPreview: PatientAssessment = useMemo(
    () => ({
      id: draftId,
      patientName: patientName.trim() || 'Unregistered Patient',
      age: ageNum,
      sex,
      heightCm: heightNum,
      weightKg: weightNum,
      bmi: derivedBmi,
      vitals,
      recordedAt: activeSaved?.recordedAt ?? '',
      status: 'active',
      operatorId: operatorId.trim() || undefined,
      source: 'nurse-entry',
      clinicalNotes,
    }),
    [draftId, patientName, ageNum, sex, heightNum, weightNum, derivedBmi, vitals, activeSaved?.recordedAt, operatorId, clinicalNotes]
  );

  const activeEval = useMemo(
    () => evaluateAssessmentVital(focusedVital, liveAssessmentPreview),
    [focusedVital, liveAssessmentPreview]
  );

  const focusedMeshes = useMemo(() => {
    if (focusedVital === 'painScore') {
      return PAIN_REGION_MESHES[vitals.painRegion] ?? [];
    }
    return VITAL_FOCUS_META[focusedVital].meshes;
  }, [focusedVital, vitals.painRegion]);

  const focusedOverrides = useMemo<Record<string, EvaluatedMeshOverride>>(() => {
    const color =
      activeEval.status === 'critical'
        ? '#ef4444'
        : activeEval.status === 'borderline'
          ? '#f59e0b'
          : activeEval.status === 'low'
            ? '#38bdf8'
            : '#22c55e';
    const out: Record<string, EvaluatedMeshOverride> = {};
    for (const m of focusedMeshes) {
      out[m] = { emissive: color, emissiveIntensity: 0.45 };
    }
    return out;
  }, [focusedMeshes, activeEval.status]);

  const handleStartNew = () => {
    clearActiveAssessment();
    setActiveDbPatientId(null);
    setLinkedDbPatient(null);
    setDraftId(`assess-${Date.now()}`);
    setPatientName('');
    setAgeStr('55');
    setSex('male');
    setHeightStr('170');
    setWeightStr('70');
    setClinicalNotes('');
    setVitals({ ...EMPTY_VITALS });
    setErrors({});
    setSavedNotice(null);
    setDbError(null);
    resetView();
  };

  const handleLoadAssessment = (a: PatientAssessment) => {
    selectAssessment(a.id);
    setDraftId(a.id);
    setPatientName(a.patientName);
    setAgeStr(String(a.age));
    setSex(a.sex);
    setHeightStr(String(a.heightCm));
    setWeightStr(String(a.weightKg));
    setOperatorId(a.operatorId ?? 'RN-01');
    setClinicalNotes(a.clinicalNotes);
    setVitals({ ...a.vitals });
    setErrors({});
    setSavedNotice(`Loaded ${a.source === 'demo' ? 'Demo Record' : 'Assessment'} (${new Date(a.recordedAt).toLocaleString()})`);
    if (a.anatomyConfig) {
      applyAnatomyConfigToStores(a.anatomyConfig);
    }
  };

  const handleResetBodyAppearance = () => {
    resetExplorer();
    resetView();
    setSavedNotice(
      activeSaved
        ? 'Restored default body appearance in preview. Click Save Assessment to update the saved record.'
        : 'Restored default body appearance.'
    );
  };

  const handleSaveAndVisualize = async (focusLive: boolean) => {
    if (saving) return;
    const validation = validateAssessmentInput({
      patientName,
      age: Number(ageStr),
      heightCm: Number(heightStr),
      weightKg: Number(weightStr),
      vitals,
    });
    setErrors(validation);
    setDbError(null);
    if (Object.keys(validation).length > 0) {
      setSavedNotice(null);
      return;
    }

    const anatomyConfig = captureCurrentAnatomyConfig({
      sex,
      heightCm: Number(heightStr),
      weightKg: Number(weightStr),
      age: Number(ageStr),
      waistCm: validWaist,
      hipCm: validHip,
      chestCm: validChest,
    });

    setSaving(true);
    try {
      const patient =
        linkedDbPatient ??
        (await createPatientRecord({
          fullName: patientName,
          age: Number(ageStr),
          anatomicalReference: sex,
          heightCm: Number(heightStr),
          weightKg: Number(weightStr),
        }));
      setLinkedDbPatient(patient);
      setActiveDbPatientId(patient.id);

      const dbAssess = await createAssessmentRecord({
        patientId: patient.id,
        recordedBy: operatorId.trim() || null,
        ageAtAssessment: Number(ageStr),
        heightCm: Number(heightStr),
        weightKg: Number(weightStr),
        systolicBp: vitals.systolicBp,
        diastolicBp: vitals.diastolicBp,
        heartRate: vitals.heartRate,
        spo2: vitals.spo2,
        respiratoryRate: vitals.respiratoryRate,
        bodyTemp: vitals.bodyTemp,
        bloodGlucose: vitals.bloodGlucose,
        glucoseContext: vitals.glucoseContext,
        painScore: vitals.painScore,
        painRegion: vitals.painRegion,
        notes: clinicalNotes,
        anatomyConfigJson: JSON.stringify(anatomyConfig),
      });

      const record: PatientAssessment = {
        ...liveAssessmentPreview,
        id: dbAssess.id,
        recordedAt: dbAssess.recorded_at,
        status: 'active',
        source: 'nurse-entry',
        anatomyConfig,
      };
      saveAssessment(record);
      setDraftId(record.id);
      setSavedNotice(
        `Saved to SQLite (${patient.patient_code} • ${dbAssess.assessment_code}) and synchronized with 3D.`
      );
    } catch (err) {
      setDbError(err instanceof Error ? err.message : 'Database save failed.');
      setSavedNotice(null);
      return;
    } finally {
      setSaving(false);
    }

    if (focusLive) {
      const meta = VITAL_FOCUS_META[focusedVital];
      flyTo(meta.focusCam, meta.focusTarget);
    }
  };

  const updateVitalField = <K extends keyof AssessmentVitals>(
    key: K,
    val: AssessmentVitals[K]
  ) => {
    setVitals((prev) => ({ ...prev, [key]: val }));
    if (activeAssessmentId) {
      updateActiveAssessmentVitals({ [key]: val } as Partial<AssessmentVitals>);
    }
  };

  const handleSelectVitalFocus = (key: VitalFocusKey) => {
    setFocusedVital(key);
    if (key === 'heartRate') setSelectedVitalKey('heartRate');
    else setSelectedVitalKey(null);
    const meta = VITAL_FOCUS_META[key];
    flyTo(meta.focusCam, meta.focusTarget);
  };

  const compareBaseline = useMemo(() => {
    if (assessments.length === 0) return null;
    return assessments.find((a) => a.id !== draftId) ?? assessments[0];
  }, [assessments, draftId]);

  return (
    <div className="mx-auto max-w-[1640px] space-y-4 overflow-x-hidden px-3 pb-24 pt-3 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-[#1E88FF]" />
            <h1 className="text-lg font-bold tracking-tight text-white sm:text-2xl">
              Patient Data &amp; Live Patient Monitoring
            </h1>
          </div>
          <p className="text-xs text-slate-400">
            Patient-specific reference anatomy • Age- &amp; context-aware reference intervals • Educational monitoring only
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleStartNew}
            className="flex items-center gap-1.5 rounded-2xl border border-[#1E88FF]/40 bg-[#1E88FF]/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-[#1E88FF]/25"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            Start New Patient Assessment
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

      {/* Main 12-Col Clinical Workstation */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LEFT: Patient Registration & Editable Vitals Form */}
        <section className="glass-card space-y-3 rounded-3xl p-4 lg:col-span-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-300">
              <UserCheck className="h-4 w-4" />
              Patient Registration &amp; Vitals
            </span>
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-200">
              BMI: {derivedBmi > 0 ? derivedBmi : '—'}
            </span>
          </div>

          {/* Patient Identity */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="col-span-2">
              <label className="mb-1 block text-[11px] font-medium text-slate-300">
                Patient Name / ID
              </label>
              <input
                type="text"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Enter patient name or ward ID"
                className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-1.5 text-xs text-white outline-none focus:border-[#1E88FF]"
              />
              {errors.patientName && (
                <p className="mt-0.5 text-[10px] text-rose-400">{errors.patientName}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-300">Age (years)</label>
              <input
                type="number"
                value={ageStr}
                onChange={(e) => setAgeStr(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-1.5 text-xs text-white outline-none focus:border-[#1E88FF]"
              />
              {errors.age && <p className="mt-0.5 text-[10px] text-rose-400">{errors.age}</p>}
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-300">
                Anatomical Reference
              </label>
              <select
                value={sex}
                onChange={(e) => setSex(e.target.value as PatientSex)}
                className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#1E88FF]"
              >
                <option value="male">Male Reference</option>
                <option value="female">Female Reference (Z-Anatomy base)</option>
                <option value="child">Pediatric Reference (scaled)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-300">Height (cm)</label>
              <input
                type="number"
                value={heightStr}
                onChange={(e) => setHeightStr(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-1.5 text-xs text-white outline-none focus:border-[#1E88FF]"
              />
              {errors.heightCm && (
                <p className="mt-0.5 text-[10px] text-rose-400">{errors.heightCm}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-300">Weight (kg)</label>
              <input
                type="number"
                value={weightStr}
                onChange={(e) => setWeightStr(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-3 py-1.5 text-xs text-white outline-none focus:border-[#1E88FF]"
              />
              {errors.weightKg && (
                <p className="mt-0.5 text-[10px] text-rose-400">{errors.weightKg}</p>
              )}
            </div>

            {/* Optional Body Circumferences (only applied when entered) */}
            <div className="col-span-2 grid grid-cols-3 gap-1.5 pt-1">
              <div>
                <label className="mb-1 block text-[10px] text-slate-400">Waist cm (opt.)</label>
                <input
                  type="number"
                  placeholder="e.g. 88"
                  value={vitals.waistCm ?? ''}
                  onChange={(e) => updateVitalField('waistCm', parseNullableNumber(e.target.value))}
                  className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-2 py-1 text-xs text-white outline-none focus:border-[#1E88FF]"
                />
                {errors.waistCm && <p className="mt-0.5 text-[9px] text-rose-400">{errors.waistCm}</p>}
              </div>
              <div>
                <label className="mb-1 block text-[10px] text-slate-400">Hip cm (opt.)</label>
                <input
                  type="number"
                  placeholder="e.g. 98"
                  value={vitals.hipCm ?? ''}
                  onChange={(e) => updateVitalField('hipCm', parseNullableNumber(e.target.value))}
                  className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-2 py-1 text-xs text-white outline-none focus:border-[#1E88FF]"
                />
                {errors.hipCm && <p className="mt-0.5 text-[9px] text-rose-400">{errors.hipCm}</p>}
              </div>
              <div>
                <label className="mb-1 block text-[10px] text-slate-400">Chest cm (opt.)</label>
                <input
                  type="number"
                  placeholder="e.g. 98"
                  value={vitals.chestCm ?? ''}
                  onChange={(e) => updateVitalField('chestCm', parseNullableNumber(e.target.value))}
                  className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-2 py-1 text-xs text-white outline-none focus:border-[#1E88FF]"
                />
                {errors.chestCm && <p className="mt-0.5 text-[9px] text-rose-400">{errors.chestCm}</p>}
              </div>
            </div>

            {/* Compact Body Measurements Shortcut Card */}
            <div className="col-span-2 mt-1 flex flex-col gap-2.5 rounded-xl border border-cyan-500/25 bg-cyan-950/20 p-3">
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-semibold text-cyan-200">Body Measurements</div>
                <div className="break-words text-[11px] text-slate-300">
                  {heightNum} cm • {weightNum} kg • BMI {derivedBmi.toFixed(1)}
                </div>
              </div>
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setBodyMeasurementsReturnToNurse(true);
                    setActiveInsightsCategory('Body Measurements');
                    setActiveTab('insights');
                  }}
                  className="flex min-h-[36px] w-full items-center justify-center rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 py-2 text-center text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
                >
                  View Body Measurements →
                </button>
              </div>
            </div>
          </div>

          {/* Patient Vitals */}
          <div className="grid grid-cols-2 gap-2 border-t border-white/10 pt-2.5 text-xs">
            <div>
              <label className="mb-1 block text-[11px] text-slate-300">Systolic BP (mmHg)</label>
              <input
                type="number"
                placeholder="e.g. 120"
                value={vitals.systolicBp ?? ''}
                onChange={(e) => updateVitalField('systolicBp', parseNullableNumber(e.target.value))}
                onFocus={() => handleSelectVitalFocus('bloodPressure')}
                className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#1E88FF]"
              />
              {errors.systolicBp && (
                <p className="mt-0.5 text-[10px] text-rose-400">{errors.systolicBp}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-slate-300">Diastolic BP (mmHg)</label>
              <input
                type="number"
                placeholder="e.g. 80"
                value={vitals.diastolicBp ?? ''}
                onChange={(e) => updateVitalField('diastolicBp', parseNullableNumber(e.target.value))}
                onFocus={() => handleSelectVitalFocus('bloodPressure')}
                className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#1E88FF]"
              />
              {errors.diastolicBp && (
                <p className="mt-0.5 text-[10px] text-rose-400">{errors.diastolicBp}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-slate-300">Heart Rate (bpm)</label>
              <input
                type="number"
                placeholder="e.g. 72"
                value={vitals.heartRate ?? ''}
                onChange={(e) => updateVitalField('heartRate', parseNullableNumber(e.target.value))}
                onFocus={() => handleSelectVitalFocus('heartRate')}
                className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#1E88FF]"
              />
              {errors.heartRate && (
                <p className="mt-0.5 text-[10px] text-rose-400">{errors.heartRate}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-slate-300">SpO2 (%)</label>
              <input
                type="number"
                placeholder="e.g. 98"
                value={vitals.spo2 ?? ''}
                onChange={(e) => updateVitalField('spo2', parseNullableNumber(e.target.value))}
                onFocus={() => handleSelectVitalFocus('spo2')}
                className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#1E88FF]"
              />
              {errors.spo2 && <p className="mt-0.5 text-[10px] text-rose-400">{errors.spo2}</p>}
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-slate-300">Resp. Rate (/min)</label>
              <input
                type="number"
                placeholder="e.g. 16"
                value={vitals.respiratoryRate ?? ''}
                onChange={(e) =>
                  updateVitalField('respiratoryRate', parseNullableNumber(e.target.value))
                }
                onFocus={() => handleSelectVitalFocus('respiratoryRate')}
                className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#1E88FF]"
              />
              {errors.respiratoryRate && (
                <p className="mt-0.5 text-[10px] text-rose-400">{errors.respiratoryRate}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-slate-300">Temperature (°C)</label>
              <input
                type="number"
                step="0.1"
                placeholder="e.g. 36.8"
                value={vitals.bodyTemp ?? ''}
                onChange={(e) => updateVitalField('bodyTemp', parseNullableNumber(e.target.value))}
                onFocus={() => handleSelectVitalFocus('bodyTemp')}
                className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#1E88FF]"
              />
              {errors.bodyTemp && (
                <p className="mt-0.5 text-[10px] text-rose-400">{errors.bodyTemp}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-slate-300">Blood Glucose (mg/dL)</label>
              <input
                type="number"
                placeholder="e.g. 95"
                value={vitals.bloodGlucose ?? ''}
                onChange={(e) =>
                  updateVitalField('bloodGlucose', parseNullableNumber(e.target.value))
                }
                onFocus={() => handleSelectVitalFocus('bloodGlucose')}
                className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#1E88FF]"
              />
              {errors.bloodGlucose && (
                <p className="mt-0.5 text-[10px] text-rose-400">{errors.bloodGlucose}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-slate-300">Glucose Context</label>
              <select
                value={vitals.glucoseContext}
                onChange={(e) =>
                  updateVitalField('glucoseContext', e.target.value as GlucoseContext)
                }
                className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#1E88FF]"
              >
                <option value="fasting">Fasting</option>
                <option value="random">Random</option>
                <option value="post-meal">Post-meal</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-slate-300">Pain Score (0–10)</label>
              <input
                type="number"
                min={0}
                max={10}
                placeholder="0–10"
                value={vitals.painScore ?? ''}
                onChange={(e) => updateVitalField('painScore', parseNullableNumber(e.target.value))}
                onFocus={() => handleSelectVitalFocus('painScore')}
                className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#1E88FF]"
              />
              {errors.painScore && (
                <p className="mt-0.5 text-[10px] text-rose-400">{errors.painScore}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-slate-300">Pain Region</label>
              <select
                value={vitals.painRegion}
                onChange={(e) => updateVitalField('painRegion', e.target.value as PainRegion)}
                className="w-full rounded-xl border border-white/15 bg-slate-900/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#1E88FF]"
              >
                <option value="none">None / General</option>
                <option value="head">Head</option>
                <option value="chest">Chest</option>
                <option value="abdomen">Abdomen</option>
                <option value="pelvis">Pelvis</option>
                <option value="legs">Legs</option>
              </select>
            </div>

            <div className="col-span-2">
              <label className="mb-1 block text-[11px] text-slate-300">
                Nurse / Operator ID &amp; Clinical Notes
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={operatorId}
                  onChange={(e) => setOperatorId(e.target.value)}
                  placeholder="RN-01"
                  className="w-24 rounded-xl border border-white/15 bg-slate-900/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#1E88FF]"
                />
                <input
                  type="text"
                  value={clinicalNotes}
                  onChange={(e) => setClinicalNotes(e.target.value)}
                  placeholder="Observations, posture, context..."
                  className="flex-1 rounded-xl border border-white/15 bg-slate-900/80 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#1E88FF]"
                />
              </div>
            </div>
          </div>

          {linkedDbPatient && (
            <div className="rounded-xl border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-[11px] text-sky-200">
              Linked Record: <strong>{linkedDbPatient.patient_code}</strong> (adding new visit assessment)
            </div>
          )}

          {dbError && (
            <div className="flex items-center gap-1.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>{dbError}</span>
            </div>
          )}

          {savedNotice && (
            <div className="flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>{savedNotice}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveAndVisualize(false)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : 'Save Assessment'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveAndVisualize(true)}
              className="carepal-gradient-btn flex flex-1 items-center justify-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              <Activity className="h-3.5 w-3.5" />
              Start Live Visualization
            </button>
          </div>
        </section>

        {/* RIGHT: Patient-Specific 3D Reference Body */}
        <section className="space-y-2.5 lg:col-span-8">

          {(plausibility.isUnusual || bodyMorph.isClamped) && (
            <div className="space-y-1 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-3 text-[11px] text-amber-200">
              <div className="flex items-center justify-between gap-2 font-semibold">
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  Extreme / Unusual Measurement
                </span>
                {bodyMorph.isClamped && (
                  <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-100">
                    Preview clamped
                  </span>
                )}
              </div>
              {plausibility.warnings.map((w) => (
                <p key={w}>{w}</p>
              ))}
            </div>
          )}

          {/* Integrated Body 3D Top Bar: Organ Selection + Z-Anatomy Layers + Reset Body Appearance */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-full px-2.5 py-0.5 font-bold"
                style={{
                  backgroundColor: `${bodyMorph.bmiColorHex}22`,
                  color: bodyMorph.bmiColorHex,
                }}
              >
                BMI {bodyMorph.rawBmi} • {bodyMorph.bmiCategory}
              </span>
              {selectedOrganMesh ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1E88FF]/40 bg-[#1E88FF]/15 px-2.5 py-0.5 font-semibold text-white">
                  <Sparkles className="h-3 w-3 text-[#60B5FF]" />
                  {selectedOrganMesh} ({selectedOrganSystem})
                  <button
                    type="button"
                    onClick={() =>
                      setIsolateOrgan(isolateOrgan === selectedOrganMesh ? null : selectedOrganMesh)
                    }
                    className={`rounded px-1.5 py-0.5 text-[10px] ${
                      isolateOrgan === selectedOrganMesh ? 'bg-[#1E88FF]' : 'bg-white/10'
                    }`}
                  >
                    Isolate
                  </button>
                  <button
                    type="button"
                    onClick={() => selectOrganMesh(null)}
                    aria-label="Clear organ selection"
                    className="text-slate-300 hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ) : (
                <span className="text-slate-400">
                  Click any organ to inspect in 3D • Drag to orbit
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLayersOpen((o) => !o)}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition ${
                  layersOpen
                    ? 'border-[#1E88FF] bg-[#1E88FF] text-white'
                    : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Z-Anatomy Layers
              </button>
              <button
                type="button"
                onClick={handleResetBodyAppearance}
                className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Body Appearance
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3 xl:flex-row xl:items-start">
            {layersOpen && (
              <div className="w-full shrink-0 xl:w-[290px]">
                <AnatomySidebar
                  collapsed={false}
                  onCollapsedChange={(c) => {
                    if (c) setLayersOpen(false);
                  }}
                />
              </div>
            )}

            <div className="min-w-0 flex-1 space-y-2.5">
              <div
                ref={stageRef}
                className={`relative overflow-hidden border border-white/15 bg-[#0b1018] shadow-2xl ${
                  isCssFallback
                    ? 'fixed inset-0 z-50 h-screen w-screen rounded-none'
                    : isFullscreen
                      ? 'h-screen w-screen rounded-none'
                      : 'h-[420px] w-full rounded-3xl sm:h-[540px]'
                }`}
              >
                {/* LEFT SIDE ANNOTATION: AGE */}
                <div className="pointer-events-none absolute left-2.5 top-1/2 z-10 -translate-y-1/2 rounded-2xl border border-white/15 bg-[#060D1F]/88 px-2.5 py-2 backdrop-blur-md">
                  <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                    Age
                  </div>
                  <div className="text-xs font-bold text-white sm:text-sm">
                    {ageNum > 0 ? ageNum : '—'}{' '}
                    <span className="text-[10px] font-normal text-slate-400">years</span>
                  </div>
                </div>

                {/* RIGHT SIDE ANNOTATION: WEIGHT */}
                <div className="pointer-events-none absolute right-2.5 top-1/2 z-10 -translate-y-1/2 rounded-2xl border border-white/15 bg-[#060D1F]/88 px-2.5 py-2 text-right backdrop-blur-md">
                  <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                    Weight
                  </div>
                  <div className="text-xs font-bold text-white sm:text-sm">
                    {weightNum}{' '}
                    <span className="text-[10px] font-normal text-slate-400">kg</span>
                  </div>
                </div>

                {webglSupported ? (
                  <ModelErrorBoundary fallbackTitle="3D Patient Viewer Error">
                    <AnatomyCanvas
                      fitDependency={`${draftId}-${appliedAvatarScale}-${sex}-${activeLayerPreset}`}
                      reducedMotion={reducedMotion}
                      quality={renderQuality}
                      anatomicalSex={sex}
                      onSwitchToMale={() => setSex('male')}
                    >
                      <ZAnatomyBody
                        internalFocus={false}
                        highlightMeshes={focusedMeshes}
                        meshOverrides={focusedOverrides}
                        assemblyScale={appliedAvatarScale}
                        bodyMorph={bodyMorph}
                        anatomicalSex={sex}
                      />
                      <HeightMeasurementGuide heightCm={heightNum} scale={appliedAvatarScale} />
                    </AnatomyCanvas>
                  </ModelErrorBoundary>
                ) : (
                  <WebGLUnavailableCard />
                )}

                {/* Bottom quick preset & camera bar */}
                <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-1.5 rounded-2xl border border-white/15 bg-[#060D1F]/88 px-2.5 py-2 backdrop-blur-md">
                  <div className="flex flex-wrap gap-1">
                    {(['front', 'back'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPreset(p)}
                        className="rounded-lg bg-white/10 px-2.5 py-1 text-[10px] font-semibold capitalize text-white hover:bg-[#1E88FF]"
                      >
                        {p}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={resetView}
                      className="rounded-lg bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#1E88FF]"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(activeLayerPreset === 'internal_organs' || activeLayerPreset === 'muscles') && (
                      <button
                        type="button"
                        onClick={toggleFatLayer}
                        className={`rounded-lg px-2.5 py-1 text-[10px] font-semibold ${
                          fatLayerVisible
                            ? 'border border-amber-400/40 bg-amber-500/25 text-amber-200'
                            : 'bg-white/10 text-slate-300 hover:text-white'
                        }`}
                      >
                        Fat layer: {fatLayerVisible ? 'ON' : 'OFF'}
                      </button>
                    )}
                    {(
                      [
                        ['external', 'External Body'],
                        ['internal_organs', 'Internal Anatomy'],
                        ['muscles', 'Muscles'],
                        ['skeleton', 'Skeleton'],
                      ] as const
                    ).map(([presetId, lbl]) => (
                      <button
                        key={presetId}
                        type="button"
                        onClick={() => setLayerPreset(presetId)}
                        className={`rounded-lg px-2.5 py-1 text-[10px] font-semibold ${
                          activeLayerPreset === presetId
                            ? 'bg-[#1E88FF] text-white'
                            : 'bg-white/10 text-slate-300 hover:text-white'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <ControlBar />
            </div>

            {selectedOrganMesh && (
              <div className="w-full shrink-0 xl:w-[320px]">
                <OrganDetailViewer
                  selectedMeshName={selectedOrganMesh}
                  selectedSystemId={selectedOrganSystem}
                  onClose={() => selectOrganMesh(null)}
                />
              </div>
            )}
          </div>

          <p className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-slate-400">
            Estimated Reference Avatar (Z-Anatomy male base; height/weight-scaled external
            silhouette only — internal organs keep anatomical proportions; not a patient CT/MRI scan).
          </p>
        </section>
      </div>

      {/* BELOW: Assessment History & Comparison */}
      <section className="glass-card rounded-3xl p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white">
            <History className="h-4 w-4 text-[#1E88FF]" />
            Saved Assessment History &amp; Comparison ({assessments.length})
          </div>
          {compareBaseline && (
            <span className="text-[11px] text-slate-400">
              Comparing against: <strong className="text-slate-200">{compareBaseline.patientName}</strong>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
          {assessments.map((a) => {
            const isActive = a.id === activeAssessmentId;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => handleLoadAssessment(a)}
                className={`rounded-2xl border p-3 text-left transition ${
                  isActive
                    ? 'border-[#1E88FF] bg-[#1E88FF]/15'
                    : 'border-white/10 bg-white/[0.03] hover:bg-white/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-bold text-white">{a.patientName}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase ${
                      a.source === 'demo'
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {a.source === 'demo' ? 'Demo Data' : 'Clinical Record'}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  {a.age}y • {a.sex} • {a.heightCm} cm / {a.weightKg} kg (BMI {a.bmi})
                </div>
                <div className="mt-1.5 flex flex-wrap gap-2 text-[10px] text-slate-300">
                  <span>BP: {a.vitals.systolicBp ?? '—'}/{a.vitals.diastolicBp ?? '—'}</span>
                  <span>HR: {a.vitals.heartRate ?? '—'}</span>
                  <span>SpO2: {a.vitals.spo2 ?? '—'}%</span>
                  <span>RR: {a.vitals.respiratoryRate ?? '—'}</span>
                  <span>Glu: {a.vitals.bloodGlucose ?? '—'} ({a.vitals.glucoseContext})</span>
                </div>
                <div className="mt-1 text-[10px] text-slate-500">
                  {new Date(a.recordedAt).toLocaleString()} {a.operatorId ? `• ${a.operatorId}` : ''}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
