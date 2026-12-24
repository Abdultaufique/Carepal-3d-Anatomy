import { apiUrl } from '../../services/apiBase';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Clock,
  Download,
  FileText,
  History,
  Lock,
  Pill,
  ShieldCheck,
  Stethoscope,
  TrendingUp,
  UserPlus,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type * as THREE from 'three';
import {
  buildClinicalFocusMeshOverrides,
  computeFocusCameraFromScene,
} from '../../anatomy/ClinicalAnatomyFocusController';
import { getAnatomyAssetByConceptId } from '../../anatomy/AnatomyAssetRegistry';
import { useFullscreen } from '../../hooks/useFullscreen';
import { useWebGLSupport } from '../../hooks/useWebGLSupport';
import { AnatomyCanvas } from '../../scene/AnatomyCanvas';
import { ZAnatomyBody } from '../../scene/ZAnatomyBody';
import { ModelErrorBoundary, WebGLUnavailableCard } from '../../scenes/WebGLFallback';
import {
  addManualObservation,
  revokeClinicalCaseShare,
  shareClinicalCase,
  type ClinicalActorHeaders,
} from '../../services/clinicalCasesService';
import { useCameraStore } from '../../stores/useCameraStore';
import { useExplorerStore } from '../../stores/useExplorerStore';
import {
  CLINICAL_ROLES,
  type ClinicalCaseDetailBundle,
  type ClinicalRole,
} from '../../types/clinicalCases';
import { CanvasStageToolbar } from '../ui/CanvasStageToolbar';
import { DocumentUploadAndReview } from './DocumentUploadAndReview';

type CaseTab =
  | 'overview'
  | 'documents'
  | 'observations'
  | 'treatment'
  | 'anatomy'
  | 'recovery'
  | 'history';

interface ClinicalCaseDetailViewProps {
  bundle: ClinicalCaseDetailBundle;
  actor: ClinicalActorHeaders;
  providerStatus: {
    geminiDemoEnabled: boolean;
    allowRealPatientGemini: boolean;
    geminiModel: string;
    geminiKeyConfigured: boolean;
    activeDefaultProvider: string;
  } | null;
  onBack: () => void;
  onRefresh: () => Promise<void>;
}

const ROUTE_PATHWAYS: Record<string, string> = {
  oral: 'Oral: Mouth → Pharynx → Esophagus → Stomach / Intestine → Absorption (Educational Pathway)',
  po: 'Oral: Mouth → Pharynx → Esophagus → Stomach / Intestine → Absorption (Educational Pathway)',
  iv: 'IV: Venous Access → Bloodstream Circulation (Educational Pathway)',
  im: 'IM: Muscle Tissue → Capillary Absorption (Educational Pathway)',
  sc: 'Subcutaneous: Subcutaneous Tissue → Absorption (Educational Pathway)',
};

export function ClinicalCaseDetailView({
  bundle,
  actor,
  providerStatus,
  onBack,
  onRefresh,
}: ClinicalCaseDetailViewProps) {
  const { caseRecord, template, documents, extractions, observations, medicationOrders, medicationAdministrations, treatmentEvents, anatomyFindings, recoveryObservations, shares, auditLog } =
    bundle;

  const [activeTab, setActiveTab] = useState<CaseTab>('overview');
  const [obsCategory, setObsCategory] = useState<'vital' | 'nursing'>('vital');
  const [obsType, setObsType] = useState('');
  const [obsValue, setObsValue] = useState('');
  const [obsUnit, setObsUnit] = useState('');
  const [obsDate, setObsDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [obsTime, setObsTime] = useState('09:00');
  const [shareUserId, setShareUserId] = useState('');
  const [shareLabel, setShareLabel] = useState('');
  const [shareRole, setShareRole] = useState<ClinicalRole>('Nurse');
  const [shareConsent, setShareConsent] = useState(false);
  const [actionErr, setActionErr] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const { isFullscreen, isCssFallback, toggleFullscreen } = useFullscreen(stageRef);
  const webglSupported = useWebGLSupport();
  const { renderQuality, setRenderQuality } = useExplorerStore();
  const { flyTo, flyToRegion, resetView } = useCameraStore();
  const bodyRootRef = useRef<THREE.Group | null>(null);
  const [focusFindingId, setFocusFindingId] = useState<string | null>(
    anatomyFindings.find((a) => a.available_3d_asset)?.id ?? null
  );

  const activeFocusFinding = useMemo(
    () =>
      anatomyFindings.find((a) => a.id === focusFindingId) ??
      anatomyFindings.find((a) => a.available_3d_asset) ??
      null,
    [anatomyFindings, focusFindingId]
  );

  const clinicalFocusActive = Boolean(activeFocusFinding && activeFocusFinding.available_3d_asset);

  // Build evidence-linked mesh overrides from verified anatomyFindings
  const meshOverrides = useMemo(() => {
    if (!activeFocusFinding || !activeFocusFinding.available_3d_asset) return {};
    const asset = getAnatomyAssetByConceptId(activeFocusFinding.anatomical_structure_id);
    return buildClinicalFocusMeshOverrides(
      activeFocusFinding.asset_mesh_names,
      asset?.supportingMeshNames ?? []
    );
  }, [activeFocusFinding]);

  const handleFocusTarget = (findingId?: string) => {
    const target =
      (findingId ? anatomyFindings.find((a) => a.id === findingId) : activeFocusFinding) ?? null;
    if (!target) return;
    setFocusFindingId(target.id);
    if (!target.available_3d_asset) return;
    if (bodyRootRef.current) {
      const pose = computeFocusCameraFromScene(bodyRootRef.current, target.asset_mesh_names);
      if (pose) {
        flyTo(pose.position, pose.target);
        return;
      }
    }
    flyToRegion(
      (target.body_region as 'head' | 'chest' | 'abdomen' | 'pelvis' | 'legs' | 'full') || 'full'
    );
  };

  const handleFullBodyReset = () => {
    setFocusFindingId(null);
    resetView();
  };

  const isDentalOnly = caseRecord.template_id === 'dental-cavity';
  const isOrthoCase = caseRecord.template_id === 'orthopedics-fracture';

  const [nowMs] = useState(() => Date.now());

  // Documented treatment plan elapsed / remaining days (never invented)
  const recoveryPlanMetrics = useMemo(() => {
    if (!caseRecord.planned_recovery_days || !caseRecord.treatment_start_date) return null;
    const startMs = Date.parse(caseRecord.treatment_start_date);
    if (!Number.isFinite(startMs)) return null;
    const elapsedDays = Math.max(0, Math.floor((nowMs - startMs) / 86400000));
    const remainingDays = Math.max(0, caseRecord.planned_recovery_days - elapsedDays);
    return {
      plannedDays: caseRecord.planned_recovery_days,
      elapsedDays,
      remainingDays,
      source: caseRecord.recovery_source || 'Documented clinical record',
    };
  }, [caseRecord.planned_recovery_days, caseRecord.treatment_start_date, caseRecord.recovery_source, nowMs]);

  const handleAddObs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!obsType.trim() || !obsValue.trim()) return;
    setActionErr(null);
    try {
      await addManualObservation(
        caseRecord.id,
        {
          observation_category: obsCategory,
          observation_type: obsType.trim(),
          raw_value: obsValue.trim(),
          unit: obsUnit.trim(),
          observed_date: obsDate,
          observed_time: obsTime,
        },
        actor
      );
      setObsType('');
      setObsValue('');
      setObsUnit('');
      await onRefresh();
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Failed to add observation.');
    }
  };

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shareUserId.trim()) return;
    setActionErr(null);
    try {
      await shareClinicalCase(
        caseRecord.id,
        {
          user_id: shareUserId.trim(),
          user_label: shareLabel.trim() || shareUserId.trim(),
          role: shareRole,
          consent_documented: shareConsent,
        },
        actor
      );
      setShareUserId('');
      setShareLabel('');
      setShareConsent(false);
      await onRefresh();
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Failed to share case.');
    }
  };

  const tabs: { id: CaseTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: Stethoscope },
    { id: 'documents', label: `Documents (${documents.length})`, icon: FileText },
    { id: 'observations', label: `Observations (${observations.length})`, icon: Activity },
    { id: 'treatment', label: 'Treatment', icon: Pill },
    { id: 'anatomy', label: 'Anatomy', icon: ShieldCheck },
    { id: 'recovery', label: 'Recovery', icon: TrendingUp },
    { id: 'history', label: 'Activity History', icon: History },
  ];

  return (
    <div className="space-y-4">
      {/* Breadcrumb & Case Header */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
            aria-label="Back to Clinical Cases"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
              <span>Clinical Cases</span>
              <span>/</span>
              <span className="font-mono text-cyan-300">{caseRecord.case_code}</span>
              <span className="rounded-full border border-sky-400/30 bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-200">
                {caseRecord.case_status}
              </span>
            </div>
            <h2 className="truncate text-base font-bold text-white sm:text-lg">
              {caseRecord.case_title}
            </h2>
            <div className="text-[11px] text-slate-300">
              {caseRecord.patient_alias || 'Anonymous Alias'}
              {caseRecord.age !== null ? ` • ${caseRecord.age}y` : ''}
              {caseRecord.sex ? ` • ${caseRecord.sex}` : ''}
              {' • '}
              {caseRecord.case_category} (Template v{caseRecord.template_version})
            </div>
          </div>
        </div>

        <a
          href={apiUrl(`/api/clinical-cases/${encodeURIComponent(caseRecord.id)}/export`)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
        >
          <Download className="h-3.5 w-3.5 text-[#1E88FF]" />
          Export JSON
        </a>
      </div>

      {actionErr && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/15 p-3 text-xs text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{actionErr}</span>
        </div>
      )}

      {/* 7 Required Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-white/10 bg-[#060D1F] p-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-[#1E88FF] text-white'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="glass-card space-y-3 rounded-3xl p-4 lg:col-span-7">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-200">
              Case Summary &amp; Template Fields
            </h3>
            <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                <div className="text-[10px] text-slate-400">Category</div>
                <div className="font-semibold text-white">{caseRecord.case_category}</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                <div className="text-[10px] text-slate-400">Affected Body Part</div>
                <div className="font-semibold text-white">
                  {caseRecord.affected_body_part || 'Pending document verification'}
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                <div className="text-[10px] text-slate-400">Privacy Mode</div>
                <div className="font-semibold text-white">
                  {caseRecord.mode === 'educational_demo' ? 'Educational Demo' : 'Authorized Patient'}
                </div>
              </div>
            </div>

            {template && Object.keys(caseRecord.template_values).length > 0 && (
              <div className="space-y-1.5 pt-2">
                <div className="text-[11px] font-semibold text-slate-300">
                  {template.title} Details (v{caseRecord.template_version})
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {Object.entries(caseRecord.template_values).map(([k, v]) => (
                    <div key={k} className="rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2 text-xs">
                      <div className="text-[10px] text-slate-400">{k}</div>
                      <div className="font-medium text-white">{String(v)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {isDentalOnly && (
              <div className="rounded-xl border border-cyan-500/25 bg-cyan-950/20 p-2.5 text-[11px] text-cyan-200">
                Dental-focused template active: unrelated full-body vitals and systemic medical history are not required.
              </div>
            )}
          </div>

          <div className="glass-card space-y-3 rounded-3xl p-4 lg:col-span-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-200">
              Verified Anatomical Findings ({anatomyFindings.length})
            </h3>
            {anatomyFindings.length === 0 ? (
              <p className="text-xs text-slate-400">
                No verified anatomical findings yet. Upload and verify a medical record in the Documents tab.
              </p>
            ) : (
              <div className="space-y-2">
                {anatomyFindings.map((af) => (
                  <div key={af.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">{af.display_name}</span>
                      <span className="rounded bg-sky-500/20 px-2 py-0.5 text-[10px] text-sky-200">
                        {af.laterality}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-300">{af.finding_summary}</div>
                    {!af.available_3d_asset && (
                      <div className="mt-1 text-[10px] text-amber-300">
                        Dedicated 3D sub-asset unavailable; using annotated reference.
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: DOCUMENTS */}
      {activeTab === 'documents' && (
        <DocumentUploadAndReview
          caseId={caseRecord.id}
          caseMode={caseRecord.mode}
          documents={documents}
          extractions={extractions}
          actor={actor}
          providerStatus={providerStatus}
          onRefresh={onRefresh}
        />
      )}

      {/* TAB 3: OBSERVATIONS */}
      {activeTab === 'observations' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="glass-card space-y-2.5 rounded-3xl p-4 lg:col-span-8">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-200">
              Chronological Vital &amp; Nursing Observations ({observations.length})
            </h3>
            {observations.length === 0 ? (
              <p className="text-xs text-slate-400">
                No verified observations yet. Approve an extracted document or log an observation.
              </p>
            ) : (
              <div className="space-y-2">
                {observations.map((obs) => (
                  <div
                    key={obs.id}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-white">
                        [{obs.observation_category.toUpperCase()}] {obs.observation_type}:{' '}
                        {obs.raw_value} {obs.unit}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] text-slate-300">
                        <Clock className="h-3 w-3 text-[#1E88FF]" />
                        {obs.observed_date} {obs.observed_time}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                      <span>Provenance: {obs.provenance}</span>
                      <span>•</span>
                      <span>Confidence: {obs.confidence}</span>
                      {obs.source_snippet && <span>• &ldquo;{obs.source_snippet}&rdquo;</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={(e) => void handleAddObs(e)} className="glass-card space-y-2.5 rounded-3xl p-4 lg:col-span-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-200">
              Add Verified Observation
            </h3>
            <select
              value={obsCategory}
              onChange={(e) => setObsCategory(e.target.value as 'vital' | 'nursing')}
              className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              <option value="vital">Vital Observation</option>
              <option value="nursing">Nursing Observation</option>
            </select>
            <input
              type="text"
              required
              placeholder="Type (e.g. Systolic BP, Oral Care)"
              value={obsType}
              onChange={(e) => setObsType(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Value / Note"
                value={obsValue}
                onChange={(e) => setObsValue(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                placeholder="Unit (e.g. mmHg)"
                value={obsUnit}
                onChange={(e) => setObsUnit(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={obsDate}
                onChange={(e) => setObsDate(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white"
              />
              <input
                type="time"
                value={obsTime}
                onChange={(e) => setObsTime(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-[#1E88FF] py-2 text-xs font-semibold text-white hover:bg-sky-500"
            >
              Save Observation
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: TREATMENT (Prescription Orders vs Administrations vs Procedures) */}
      {activeTab === 'treatment' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Prescription Timeline */}
            <div className="glass-card space-y-2 rounded-3xl p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-200">
                Prescription Orders Timeline ({medicationOrders.length})
              </h3>
              {medicationOrders.length === 0 ? (
                <p className="text-xs text-slate-400">No documented prescription orders.</p>
              ) : (
                medicationOrders.map((ord) => (
                  <div key={ord.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-xs">
                    <div className="font-semibold text-white">
                      {ord.medication_name} {ord.dose} {ord.unit} • {ord.route} • {ord.frequency}
                    </div>
                    <div className="mt-1 text-[10px] text-slate-400">
                      Status: {ord.status} • Provenance: {ord.provenance}
                    </div>
                    {ROUTE_PATHWAYS[ord.route.toLowerCase()] && (
                      <div className="mt-1 text-[10px] text-cyan-300">
                        {ROUTE_PATHWAYS[ord.route.toLowerCase()]}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Administration Timeline */}
            <div className="glass-card space-y-2 rounded-3xl p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-200">
                Medication Administration Events ({medicationAdministrations.length})
              </h3>
              {medicationAdministrations.length === 0 ? (
                <p className="text-xs text-slate-400">No documented administration events.</p>
              ) : (
                medicationAdministrations.map((adm) => (
                  <div key={adm.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">
                        {adm.medication_name} {adm.dose} {adm.unit} ({adm.route})
                      </span>
                      <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] text-emerald-200">
                        {adm.administration_status}
                      </span>
                    </div>
                    <div className="mt-1 text-[10px] text-slate-400">
                      {adm.administered_at} • Operator: {adm.operator_id || 'Recorded'} • {adm.provenance}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Procedures & Orthopedic/Dental Interventions */}
          <div className="glass-card space-y-2 rounded-3xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-200">
              Documented Procedures &amp; Interventions ({treatmentEvents.length})
            </h3>
            {treatmentEvents.length === 0 ? (
              <p className="text-xs text-slate-400">No documented procedures recorded.</p>
            ) : (
              <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                {treatmentEvents.map((ev) => (
                  <div key={ev.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs">
                    <div className="font-semibold text-white">
                      {ev.procedure_name || ev.intervention}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-300">
                      Date: {ev.treatment_date} • Region: {ev.body_region} ({ev.laterality})
                    </div>
                    {ev.cast_details && (
                      <div className="mt-1 text-[11px] text-cyan-200">
                        Immobilization: {ev.cast_details}
                      </div>
                    )}
                    {ev.surgical_details && (
                      <div className="mt-1 text-[11px] text-amber-200">
                        Surgical Hardware / Details: {ev.surgical_details}
                      </div>
                    )}
                    {isOrthoCase && !ev.surgical_details && (
                      <div className="mt-1 text-[10px] text-slate-400">
                        No internal rods, plates, or screws documented.
                      </div>
                    )}
                    {ev.follow_up_instructions && (
                      <div className="mt-1 text-[10px] text-slate-400">
                        Follow-up: {ev.follow_up_instructions}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: ANATOMY (Reuses shared AnatomyCanvas + ZAnatomyBody) */}
      {activeTab === 'anatomy' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div
            ref={stageRef}
            className={`relative overflow-hidden rounded-3xl border border-white/12 bg-[#0b1018] lg:col-span-8 ${
              isCssFallback
                ? 'fixed inset-0 z-50 h-dvh w-screen rounded-none'
                : isFullscreen
                  ? 'h-dvh w-screen rounded-none'
                  : 'h-[420px] sm:h-[520px]'
            }`}
          >
            <div className="absolute left-3 right-3 top-3 z-20 flex flex-wrap items-center justify-between gap-2">
              <CanvasStageToolbar
                isFullscreen={isFullscreen}
                onToggleFullscreen={toggleFullscreen}
                quality={renderQuality}
                onChangeQuality={setRenderQuality}
                canvasContainerRef={stageRef}
              />
              <div className="flex flex-wrap items-center gap-1.5">
                {activeFocusFinding && activeFocusFinding.available_3d_asset && (
                  <button
                    type="button"
                    onClick={() => handleFocusTarget(activeFocusFinding.id)}
                    className="rounded-xl border border-cyan-400/40 bg-cyan-500/20 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/30"
                  >
                    Focus {activeFocusFinding.display_name}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleFullBodyReset}
                  className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/20"
                >
                  Full Body Reset
                </button>
              </div>
            </div>

            {webglSupported ? (
              <ModelErrorBoundary fallbackTitle="Clinical Anatomy 3D Error">
                <AnatomyCanvas
                  fitDependency={`${caseRecord.id}-${caseRecord.sex ?? 'male'}`}
                  anatomicalSex={caseRecord.sex ?? 'male'}
                >
                  <ZAnatomyBody
                    anatomicalSex={caseRecord.sex ?? 'male'}
                    nurseMode="internal"
                    forceFullBody
                    meshOverrides={meshOverrides}
                    clinicalFocusActive={clinicalFocusActive}
                    onBodyRootReady={(root) => {
                      bodyRootRef.current = root;
                    }}
                  />
                </AnatomyCanvas>
              </ModelErrorBoundary>
            ) : (
              <WebGLUnavailableCard />
            )}
          </div>

          <div className="glass-card space-y-3 rounded-3xl p-4 lg:col-span-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-200">
              Evidence-Linked Anatomy ({anatomyFindings.length})
            </h3>
            {anatomyFindings.length === 0 ? (
              <p className="text-xs text-slate-400">
                No verified anatomical structure is mapped yet. Only structures identified in verified source records are highlighted.
              </p>
            ) : (
              anatomyFindings.map((af) => {
                const isFocused = activeFocusFinding?.id === af.id;
                return (
                  <div
                    key={af.id}
                    onClick={() => handleFocusTarget(af.id)}
                    className={`cursor-pointer rounded-2xl border p-3 text-xs transition ${
                      isFocused
                        ? 'border-cyan-400/60 bg-cyan-500/15'
                        : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">
                        {af.display_name} ({af.laterality})
                      </span>
                      {af.available_3d_asset && (
                        <span className="rounded bg-cyan-500/20 px-2 py-0.5 text-[10px] font-semibold text-cyan-200">
                          {isFocused ? 'Focused' : 'Click to Focus'}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-300">{af.finding_summary}</div>
                    <div className="mt-1 text-[10px] text-slate-400">
                      System: {af.anatomical_system} • Region: {af.body_region} • Meshes:{' '}
                      {af.asset_mesh_names.join(', ') || 'None'}
                    </div>
                    {!af.available_3d_asset && (
                      <div className="mt-1.5 rounded-lg border border-amber-400/30 bg-amber-500/10 p-2 text-[10px] text-amber-200">
                        Detailed 3D anatomy asset not available.
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 6: RECOVERY */}
      {activeTab === 'recovery' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="glass-card space-y-3 rounded-3xl p-4 lg:col-span-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-200">
              Recovery Plan &amp; Verified Metric Status
            </h3>
            {recoveryPlanMetrics ? (
              <div className="space-y-2 rounded-2xl border border-cyan-500/25 bg-cyan-950/20 p-3 text-xs">
                <div className="font-semibold text-cyan-200">
                  Documented Treatment Plan (Not a guaranteed healing prediction)
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-slate-900/70 p-2">
                    <div className="text-[10px] text-slate-400">Planned</div>
                    <div className="text-sm font-bold text-white">{recoveryPlanMetrics.plannedDays}d</div>
                  </div>
                  <div className="rounded-xl bg-slate-900/70 p-2">
                    <div className="text-[10px] text-slate-400">Elapsed</div>
                    <div className="text-sm font-bold text-white">{recoveryPlanMetrics.elapsedDays}d</div>
                  </div>
                  <div className="rounded-xl bg-slate-900/70 p-2">
                    <div className="text-[10px] text-slate-400">Remaining</div>
                    <div className="text-sm font-bold text-cyan-300">{recoveryPlanMetrics.remainingDays}d</div>
                  </div>
                </div>
                <div className="text-[10px] text-slate-300">
                  Source: {recoveryPlanMetrics.source}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-xs text-slate-300">
                Recovery percentage not available — insufficient verified measurements.
              </div>
            )}
          </div>

          <div className="glass-card space-y-2 rounded-3xl p-4 lg:col-span-7">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-200">
              Longitudinal Recovery Observations ({recoveryObservations.length})
            </h3>
            {recoveryObservations.length === 0 ? (
              <p className="text-xs text-slate-400">No longitudinal recovery observations recorded yet.</p>
            ) : (
              recoveryObservations.map((r) => (
                <div key={r.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">{r.metric}</span>
                    <span className="rounded bg-sky-500/20 px-2 py-0.5 text-[10px] text-sky-200">
                      {r.observation_kind.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-200">{r.value}</div>
                  <div className="mt-1 text-[10px] text-slate-400">{r.observed_at}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 7: ACTIVITY HISTORY & RBAC SHARING */}
      {activeTab === 'history' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="glass-card space-y-3 rounded-3xl p-4 lg:col-span-5">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-200">
              <Lock className="h-3.5 w-3.5" />
              Case Access &amp; Consent Sharing
            </h3>
            <form onSubmit={(e) => void handleShare(e)} className="space-y-2 text-xs">
              <input
                type="text"
                required
                placeholder="Collaborator User ID (e.g. nurse-02)"
                value={shareUserId}
                onChange={(e) => setShareUserId(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
              />
              <input
                type="text"
                placeholder="Display Label (e.g. Ward Nurse)"
                value={shareLabel}
                onChange={(e) => setShareLabel(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
              />
              <select
                value={shareRole}
                onChange={(e) => setShareRole(e.target.value as ClinicalRole)}
                className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
              >
                {CLINICAL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-2 text-[11px] text-slate-300">
                <input
                  type="checkbox"
                  checked={shareConsent}
                  onChange={(e) => setShareConsent(e.target.checked)}
                />
                Explicit patient/manager consent documented
              </label>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1E88FF] py-2 font-semibold text-white hover:bg-sky-500"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Grant Case Access
              </button>
            </form>

            <div className="space-y-1.5 pt-2">
              {shares.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-white">
                      {s.user_label} ({s.role})
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {s.revoked_at ? `Revoked ${s.revoked_at}` : `Consent: ${s.consent_documented ? 'Yes' : 'No'}`}
                    </div>
                  </div>
                  {!s.revoked_at && (
                    <button
                      type="button"
                      onClick={() => void revokeClinicalCaseShare(caseRecord.id, s.id, actor).then(onRefresh)}
                      className="rounded-lg bg-rose-500/20 px-2 py-1 text-[10px] font-semibold text-rose-200 hover:bg-rose-500/30"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card space-y-2 rounded-3xl p-4 lg:col-span-7">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-200">
              Audit &amp; Activity History ({auditLog.length})
            </h3>
            <div className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
              {auditLog.map((a) => (
                <div key={a.id} className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">{a.action}</span>
                    <span className="text-[10px] text-slate-400">{a.created_at}</span>
                  </div>
                  <div className="text-[10px] text-slate-300">
                    Actor: {a.actor_id} ({a.actor_role})
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
