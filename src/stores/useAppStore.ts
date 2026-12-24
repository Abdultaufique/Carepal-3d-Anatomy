import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import medicinesData from '../data/medicines.json';
import modelsData from '../data/models.json';
import rangesData from '../data/ranges.json';
import { localVitalsRepo } from '../data/vitalsRepo';
import type { AppLanguage } from '../data/i18n';
import type {
  BodyPose,
  CameraPreset,
  LayerKey,
  MedicationDoseItem,
  MedicineItem,
  ModelVariantConfig,
  NavTab,
  OrganId,
  PatientProfile,
  PatientSex,
  VitalHistoryPoint,
  VitalKey,
} from '../types';
import type { AssessmentVitals, PatientAssessment } from '../types/assessment';

export interface DraftPatientPreview {
  patientName: string;
  age: number;
  sex: 'male' | 'female';
  heightCm: number;
  weightKg: number;
  waistCm: number | null;
  hipCm: number | null;
  chestCm: number | null;
}

export const MEDICINES = medicinesData as MedicineItem[];
export const MODEL_VARIANTS = modelsData as ModelVariantConfig[];

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today'];

function buildInitialVitals(): Record<VitalKey, number> {
  const result = {} as Record<VitalKey, number>;
  for (const v of rangesData.vitals) {
    result[v.key as VitalKey] = v.defaultValue;
  }
  return result;
}

function buildSeededHistory(): Record<VitalKey, VitalHistoryPoint[]> {
  const result = {} as Record<VitalKey, VitalHistoryPoint[]>;
  for (const v of rangesData.vitals) {
    const base = v.defaultValue;
    const step = v.step;
    result[v.key as VitalKey] = DAYS.map((day, i) => {
      const wave = Math.sin(i * 1.1) * (v.normalMax - v.normalMin) * 0.12;
      const val =
        step < 1
          ? Number((base + wave).toFixed(1))
          : Math.round(base + wave);
      return { day, value: val };
    });
  }
  return result;
}

const INITIAL_DOSES: MedicationDoseItem[] = [
  {
    id: 'dose-1',
    medicineId: 'paracetamol',
    name: 'Paracetamol 500mg',
    dosage: '1 tablet • Oral',
    scheduledTime: '08:30 AM',
    status: 'completed',
    reminderEnabled: true,
  },
  {
    id: 'dose-2',
    medicineId: 'aspirin',
    name: 'Aspirin Low-Dose 81mg',
    dosage: '1 tablet • Oral',
    scheduledTime: '01:00 PM',
    status: 'active',
    reminderEnabled: true,
  },
  {
    id: 'dose-3',
    medicineId: 'insulin-injection',
    name: 'Rapid Insulin (Simulated)',
    dosage: '6 units • Subcutaneous',
    scheduledTime: '07:00 PM',
    status: 'active',
    reminderEnabled: true,
  },
];

interface AppState {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;

  // 3D Viewer controls
  pose: BodyPose;
  setPose: (pose: BodyPose) => void;
  cameraPreset: CameraPreset;
  cameraResetNonce: number;
  setCameraPreset: (preset: CameraPreset) => void;
  resetCamera: () => void;
  layers: Record<LayerKey, number>; // opacity 0..1
  setLayerOpacity: (layer: LayerKey, opacity: number) => void;
  xrayMode: boolean;
  toggleXrayMode: () => void;
  selectedOrgan: OrganId | null;
  setSelectedOrgan: (organ: OrganId | null) => void;
  selectedModelId: string;
  setSelectedModelId: (id: string) => void;

  // Vitals & History
  vitals: Record<VitalKey, number>;
  vitalHistory: Record<VitalKey, VitalHistoryPoint[]>;
  selectedVitalChart: VitalKey | null;
  setSelectedVitalChart: (key: VitalKey | null) => void;
  updateVital: (key: VitalKey, value: number) => void;
  resetVitals: () => void;

  // Medicine Simulator & Tracker
  selectedMedicineId: string;
  setSelectedMedicineId: (id: string) => void;
  medMinutesSinceDose: number;
  setMedMinutesSinceDose: (min: number) => void;
  medPlaying: boolean;
  setMedPlaying: (playing: boolean) => void;
  medDoses: MedicationDoseItem[];
  toggleDoseStatus: (id: string) => void;
  toggleDoseReminder: (id: string) => void;

  // Special Cases
  activeCaseId: string;
  setActiveCaseId: (id: string) => void;
  caseScrubProgress: number; // 0..1
  setCaseScrubProgress: (p: number) => void;
  kidneyPresetId: 'small-hydrated' | 'small-low-water' | 'larger-stone';
  setKidneyPresetId: (id: 'small-hydrated' | 'small-low-water' | 'larger-stone') => void;
  kidneyStoneSizeMm: number;
  setKidneyStoneSizeMm: (mm: number) => void;
  kidneyWaterIntakeL: number;
  setKidneyWaterIntakeL: (liters: number) => void;
  kidneyMedClass: 'none' | 'painkiller' | 'alpha-blocker';
  setKidneyMedClass: (med: 'none' | 'painkiller' | 'alpha-blocker') => void;

  // Flagship Oral-Tablet Journey
  journeyT: number;
  setJourneyT: (t: number) => void;
  journeyPlaying: boolean;
  setJourneyPlaying: (playing: boolean) => void;

  // Accessibility, Profile, i18n & Theme
  reducedMotion: boolean;
  toggleReducedMotion: () => void;
  tourStep: number; // -1 = dismissed, 0..3 = active step
  setTourStep: (step: number) => void;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  fontScale: 'normal' | 'large';
  toggleFontScale: () => void;
  profile: PatientProfile;
  updateProfile: (patch: Partial<PatientProfile>) => void;
  setProfileSex: (sex: PatientSex) => void;
  fallsCount: number;
  lastFallSide: 'left' | 'right';
  incrementFall: (side: 'left' | 'right') => void;
  resetFalls: () => void;
  activeInsightsCategory: string | null;
  setActiveInsightsCategory: (cat: string | null) => void;
  selectedVitalKey: VitalKey | null;
  setSelectedVitalKey: (key: VitalKey | null) => void;
  clearVitalFocus: () => void;
  heartAnimationSpeed: number;
  setHeartAnimationSpeed: (speed: number) => void;

  // Nurse Assessment & Live Patient Monitoring (separate from user account profile)
  respiratoryRate: number;
  setRespiratoryRate: (rr: number) => void;
  dailyStepGoal: number;
  setDailyStepGoal: (goal: number) => void;
  walkingCadenceSpm: number | null;
  setWalkingCadenceSpm: (cadence: number | null) => void;
  activeMinutes: number;
  setActiveMinutes: (min: number) => void;
  assessments: PatientAssessment[];
  activeAssessmentId: string | null;
  activeDbPatientId: string | null;
  setActiveDbPatientId: (id: string | null) => void;
  draftPatientPreview: DraftPatientPreview | null;
  setDraftPatientPreview: (preview: DraftPatientPreview | null) => void;
  bodyMeasurementsReturnToNurse: boolean;
  setBodyMeasurementsReturnToNurse: (value: boolean) => void;
  saveAssessment: (assessment: PatientAssessment) => void;
  selectAssessment: (id: string) => void;
  updateActiveAssessmentVitals: (patch: Partial<AssessmentVitals>) => void;
  clearActiveAssessment: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      activeTab: 'nurse',
      setActiveTab: (activeTab) =>
        set({ activeTab: activeTab === 'home' || activeTab === 'body3d' ? 'nurse' : activeTab }),

      pose: 'standing',
      setPose: (pose) => set({ pose }),
      cameraPreset: 'front',
      cameraResetNonce: 0,
      setCameraPreset: (cameraPreset) =>
        set((s) => ({ cameraPreset, cameraResetNonce: s.cameraResetNonce + 1 })),
      resetCamera: () =>
        set((s) => ({ cameraPreset: 'front', cameraResetNonce: s.cameraResetNonce + 1 })),

      layers: {
        skin: 0.28,
        muscle: 0.16,
        skeleton: 0.45,
        organs: 0.95,
        vascular: 0.72,
      },
      setLayerOpacity: (layer, opacity) =>
        set((s) => ({ layers: { ...s.layers, [layer]: opacity } })),
      xrayMode: false,
      toggleXrayMode: () =>
        set((s) => {
          const next = !s.xrayMode;
          return {
            xrayMode: next,
            layers: next
              ? { skin: 0.12, muscle: 0.05, skeleton: 0.75, organs: 0.98, vascular: 0.95 }
              : { skin: 0.28, muscle: 0.16, skeleton: 0.45, organs: 0.95, vascular: 0.72 },
          };
        }),

      selectedOrgan: 'heart',
      setSelectedOrgan: (selectedOrgan) => set({ selectedOrgan }),
      selectedModelId: 'generic-adult',
      setSelectedModelId: (selectedModelId) => set({ selectedModelId }),

      vitals: localVitalsRepo.loadVitals() || buildInitialVitals(),
      vitalHistory: localVitalsRepo.loadHistory() || buildSeededHistory(),
      selectedVitalChart: null,
      setSelectedVitalChart: (selectedVitalChart) => set({ selectedVitalChart }),
      updateVital: (key, value) =>
        set((s) => {
          const nextHistory = [...(s.vitalHistory[key] || [])];
          if (nextHistory.length > 0) {
            nextHistory[nextHistory.length - 1] = {
              ...nextHistory[nextHistory.length - 1],
              value,
            };
          }
          const nextVitals = { ...s.vitals, [key]: value };
          localVitalsRepo.saveVitals(nextVitals);
          localVitalsRepo.saveHistory({ ...s.vitalHistory, [key]: nextHistory });
          return {
            vitals: nextVitals,
            vitalHistory: { ...s.vitalHistory, [key]: nextHistory },
          };
        }),
      resetVitals: () => {
        const vitals = buildInitialVitals();
        const vitalHistory = buildSeededHistory();
        localVitalsRepo.saveVitals(vitals);
        localVitalsRepo.saveHistory(vitalHistory);
        set({ vitals, vitalHistory });
      },

      selectedMedicineId: 'paracetamol',
      setSelectedMedicineId: (selectedMedicineId) =>
        set({ selectedMedicineId, medMinutesSinceDose: 0, medPlaying: true }),
      medMinutesSinceDose: 28,
      setMedMinutesSinceDose: (medMinutesSinceDose) => set({ medMinutesSinceDose }),
      medPlaying: false,
      setMedPlaying: (medPlaying) => set({ medPlaying }),
      medDoses: INITIAL_DOSES,
      toggleDoseStatus: (id) =>
        set((s) => ({
          medDoses: s.medDoses.map((d) =>
            d.id === id
              ? { ...d, status: d.status === 'active' ? 'completed' : 'active' }
              : d
          ),
        })),
      toggleDoseReminder: (id) =>
        set((s) => ({
          medDoses: s.medDoses.map((d) =>
            d.id === id ? { ...d, reminderEnabled: !d.reminderEnabled } : d
          ),
        })),

      activeCaseId: 'kidney-stone',
      setActiveCaseId: (activeCaseId) => set({ activeCaseId, caseScrubProgress: 0.35 }),
      caseScrubProgress: 0.35,
      setCaseScrubProgress: (caseScrubProgress) => set({ caseScrubProgress }),
      kidneyPresetId: 'small-hydrated',
      setKidneyPresetId: (kidneyPresetId) => set({ kidneyPresetId }),
      kidneyStoneSizeMm: 4,
      setKidneyStoneSizeMm: (kidneyStoneSizeMm) => set({ kidneyStoneSizeMm }),
      kidneyWaterIntakeL: 2.5,
      setKidneyWaterIntakeL: (kidneyWaterIntakeL) => set({ kidneyWaterIntakeL }),
      kidneyMedClass: 'alpha-blocker',
      setKidneyMedClass: (kidneyMedClass) => set({ kidneyMedClass }),

      journeyT: 0,
      setJourneyT: (journeyT) => set({ journeyT: Math.max(0, Math.min(1, journeyT)) }),
      journeyPlaying: false,
      setJourneyPlaying: (journeyPlaying) => set({ journeyPlaying }),

      reducedMotion: false,
      toggleReducedMotion: () => set((s) => ({ reducedMotion: !s.reducedMotion })),
      tourStep: 0,
      setTourStep: (tourStep) => set({ tourStep }),
      language: 'en',
      setLanguage: (language) => set({ language }),
      theme: 'dark',
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      fontScale: 'normal',
      toggleFontScale: () =>
        set((s) => ({ fontScale: s.fontScale === 'normal' ? 'large' : 'normal' })),
      profile: {
        name: 'CarePal User',
        age: 24,
        sex: 'male',
        heightCm: 170,
        weightKg: 70,
        bodyFatPct: null,
        allergies: [],
        conditions: [],
      },
      updateProfile: (patch) =>
        set((s) => ({ profile: { ...s.profile, ...patch } })),
      setProfileSex: (sex) =>
        set((s) => ({
          profile: { ...s.profile, sex },
          activeAssessmentId: null,
          selectedModelId:
            sex === 'female'
              ? 'female-adult'
              : sex === 'child'
                ? 'pediatric-child'
                : 'male-adult',
        })),
      fallsCount: 0,
      lastFallSide: 'right',
      incrementFall: (side) =>
        set((s) => ({ fallsCount: s.fallsCount + 1, lastFallSide: side })),
      resetFalls: () => set({ fallsCount: 0 }),
      activeInsightsCategory: null,
      setActiveInsightsCategory: (activeInsightsCategory) =>
        set({ activeInsightsCategory, selectedVitalKey: null }),
      selectedVitalKey: null,
      setSelectedVitalKey: (selectedVitalKey) => set({ selectedVitalKey }),
      clearVitalFocus: () => set({ selectedVitalKey: null }),
      heartAnimationSpeed: 1,
      setHeartAnimationSpeed: (heartAnimationSpeed) => set({ heartAnimationSpeed }),

      respiratoryRate: 16,
      setRespiratoryRate: (respiratoryRate) => set({ respiratoryRate }),
      dailyStepGoal: 8000,
      setDailyStepGoal: (dailyStepGoal) =>
        set({ dailyStepGoal: Math.max(500, Math.min(30000, dailyStepGoal || 8000)) }),
      walkingCadenceSpm: null,
      setWalkingCadenceSpm: (walkingCadenceSpm) => set({ walkingCadenceSpm }),
      activeMinutes: 35,
      setActiveMinutes: (activeMinutes) => set({ activeMinutes: Math.max(0, activeMinutes || 0) }),
      assessments: [
        {
          id: 'demo-assess-1',
          patientName: 'Demo Patient A',
          age: 64,
          sex: 'male',
          heightCm: 173,
          weightKg: 76,
          bmi: 25.4,
          vitals: {
            systolicBp: 138,
            diastolicBp: 86,
            heartRate: 84,
            spo2: 96,
            respiratoryRate: 18,
            bodyTemp: 37.1,
            bloodGlucose: 142,
            glucoseContext: 'post-meal',
            painScore: 2,
            painRegion: 'chest',
          },
          recordedAt: '2026-12-21T09:15:00.000Z',
          status: 'archived',
          operatorId: 'RN-Demo-01',
          source: 'demo',
          clinicalNotes: 'Sample baseline check-in for demonstration only.',
        },
        {
          id: 'demo-assess-2',
          patientName: 'Demo Patient B',
          age: 52,
          sex: 'female',
          heightCm: 162,
          weightKg: 62,
          bmi: 23.6,
          vitals: {
            systolicBp: 116,
            diastolicBp: 74,
            heartRate: 70,
            spo2: 98,
            respiratoryRate: 15,
            bodyTemp: 36.7,
            bloodGlucose: 92,
            glucoseContext: 'fasting',
            painScore: 0,
            painRegion: 'none',
          },
          recordedAt: '2026-12-21T10:30:00.000Z',
          status: 'archived',
          operatorId: 'RN-Demo-01',
          source: 'demo',
          clinicalNotes: 'Sample fasting wellness check for demonstration only.',
        },
      ],
      activeAssessmentId: null,
      activeDbPatientId: null,
      setActiveDbPatientId: (activeDbPatientId) => set({ activeDbPatientId }),
      draftPatientPreview: null,
      setDraftPatientPreview: (draftPatientPreview) => set({ draftPatientPreview }),
      bodyMeasurementsReturnToNurse: false,
      setBodyMeasurementsReturnToNurse: (bodyMeasurementsReturnToNurse) =>
        set({ bodyMeasurementsReturnToNurse }),
      saveAssessment: (assessment) =>
        set((s) => {
          const exists = s.assessments.some((a) => a.id === assessment.id);
          const nextList = exists
            ? s.assessments.map((a) => (a.id === assessment.id ? assessment : a))
            : [assessment, ...s.assessments];
          const nextVitals = { ...s.vitals };
          if (assessment.vitals.heartRate !== null) nextVitals.heartRate = assessment.vitals.heartRate;
          if (assessment.vitals.systolicBp !== null) nextVitals.systolicBp = assessment.vitals.systolicBp;
          if (assessment.vitals.diastolicBp !== null) nextVitals.diastolicBp = assessment.vitals.diastolicBp;
          if (assessment.vitals.spo2 !== null) nextVitals.spo2 = assessment.vitals.spo2;
          if (assessment.vitals.bodyTemp !== null) nextVitals.bodyTemp = assessment.vitals.bodyTemp;
          if (assessment.vitals.bloodGlucose !== null) nextVitals.bloodSugar = assessment.vitals.bloodGlucose;
          return {
            assessments: nextList,
            activeAssessmentId: assessment.id,
            vitals: nextVitals,
            respiratoryRate: assessment.vitals.respiratoryRate ?? s.respiratoryRate,
            selectedModelId:
              assessment.sex === 'female'
                ? 'female-adult'
                : assessment.sex === 'child'
                  ? 'pediatric-child'
                  : 'male-adult',
          };
        }),
      selectAssessment: (id) =>
        set((s) => {
          const found = s.assessments.find((a) => a.id === id);
          if (!found) return {};
          const nextVitals = { ...s.vitals };
          if (found.vitals.heartRate !== null) nextVitals.heartRate = found.vitals.heartRate;
          if (found.vitals.systolicBp !== null) nextVitals.systolicBp = found.vitals.systolicBp;
          if (found.vitals.diastolicBp !== null) nextVitals.diastolicBp = found.vitals.diastolicBp;
          if (found.vitals.spo2 !== null) nextVitals.spo2 = found.vitals.spo2;
          if (found.vitals.bodyTemp !== null) nextVitals.bodyTemp = found.vitals.bodyTemp;
          if (found.vitals.bloodGlucose !== null) nextVitals.bloodSugar = found.vitals.bloodGlucose;
          return {
            activeAssessmentId: found.id,
            vitals: nextVitals,
            respiratoryRate: found.vitals.respiratoryRate ?? s.respiratoryRate,
            selectedModelId:
              found.sex === 'female'
                ? 'female-adult'
                : found.sex === 'child'
                  ? 'pediatric-child'
                  : 'male-adult',
          };
        }),
      updateActiveAssessmentVitals: (patch) =>
        set((s) => {
          const active = s.assessments.find((a) => a.id === s.activeAssessmentId);
          if (!active) return {};
          const updated: PatientAssessment = {
            ...active,
            vitals: { ...active.vitals, ...patch },
          };
          const nextVitals = { ...s.vitals };
          if (updated.vitals.heartRate !== null) nextVitals.heartRate = updated.vitals.heartRate;
          if (updated.vitals.systolicBp !== null) nextVitals.systolicBp = updated.vitals.systolicBp;
          if (updated.vitals.diastolicBp !== null) nextVitals.diastolicBp = updated.vitals.diastolicBp;
          if (updated.vitals.spo2 !== null) nextVitals.spo2 = updated.vitals.spo2;
          if (updated.vitals.bodyTemp !== null) nextVitals.bodyTemp = updated.vitals.bodyTemp;
          if (updated.vitals.bloodGlucose !== null) nextVitals.bloodSugar = updated.vitals.bloodGlucose;
          return {
            assessments: s.assessments.map((a) => (a.id === active.id ? updated : a)),
            vitals: nextVitals,
            respiratoryRate: updated.vitals.respiratoryRate ?? s.respiratoryRate,
          };
        }),
      clearActiveAssessment: () =>
        set((s) => ({
          activeAssessmentId: null,
          selectedModelId:
            s.profile.sex === 'female'
              ? 'female-adult'
              : s.profile.sex === 'child'
                ? 'pediatric-child'
                : 'male-adult',
        })),
    }),
    {
      name: 'carepal-3d-storage-v1',
      partialize: (state) => ({
        vitals: state.vitals,
        vitalHistory: state.vitalHistory,
        medDoses: state.medDoses,
        selectedModelId: state.selectedModelId,
        reducedMotion: state.reducedMotion,
        tourStep: state.tourStep,
        language: state.language,
        theme: state.theme,
        fontScale: state.fontScale,
        assessments: state.assessments,
        activeAssessmentId: state.activeAssessmentId,
        activeDbPatientId: state.activeDbPatientId,
        profile: state.profile,
        fallsCount: state.fallsCount,
        lastFallSide: state.lastFallSide,
      }),
    }
  )
);
