import {
  Activity,
  AlertTriangle,
  Archive,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  Edit3,
  FolderOpen,
  PlusCircle,
  RotateCcw,
  Search,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  type DashboardMetrics,
  type DbAssessmentRecord,
  type DbPatientRecord,
  deleteAssessmentRecord,
  deletePatientRecord,
  fetchDashboardMetrics,
  getPatientDetail,
  type PatientWithLatestAssessment,
  searchPatients,
  setPatientArchived,
  updatePatientDemographics,
} from '../services/patientRecordsService';
import { useAppStore } from '../stores/useAppStore';
import type { PatientSex } from '../types';

const PAGE_SIZE = 10;

export function PatientRecordsPage() {
  const { activeDbPatientId, setActiveTab, setActiveDbPatientId, saveAssessment } = useAppStore();

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [query, setQuery] = useState('');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<PatientWithLatestAssessment[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loadingTable, setLoadingTable] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [pendingDeleteAssessment, setPendingDeleteAssessment] =
    useState<DbAssessmentRecord | null>(null);
  const [pendingDeletePatient, setPendingDeletePatient] =
    useState<DbPatientRecord | null>(null);
  const [confirmPatientCodeInput, setConfirmPatientCodeInput] = useState('');
  const [deleting, setDeleting] = useState(false);

  const [selectedDetail, setSelectedDetail] = useState<{
    patient: DbPatientRecord;
    assessments: DbAssessmentRecord[];
  } | null>(null);
  const [editingPatient, setEditingPatient] = useState(false);
  const [editName, setEditName] = useState('');
  const [editAge, setEditAge] = useState('');
  const [editSex, setEditSex] = useState<PatientSex>('male');
  const [compareIdx, setCompareIdx] = useState<number>(1);

  const reloadRecords = useCallback(async () => {
    setLoadingTable(true);
    try {
      const [m, res] = await Promise.all([
        fetchDashboardMetrics(),
        searchPatients({ query, includeArchived, page, pageSize: PAGE_SIZE }),
      ]);
      setMetrics(m);
      setRows(res.rows);
      setTotalCount(res.totalCount);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to connect to local SQLite API server.'
      );
    } finally {
      setLoadingTable(false);
    }
  }, [query, includeArchived, page]);

  useEffect(() => {
    let active = true;
    void Promise.all([
      fetchDashboardMetrics(),
      searchPatients({ query, includeArchived, page, pageSize: PAGE_SIZE }),
    ])
      .then(([m, res]) => {
        if (!active) return;
        setMetrics(m);
        setRows(res.rows);
        setTotalCount(res.totalCount);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(
            err instanceof Error ? err.message : 'Unable to connect to local SQLite API server.'
          );
        }
      });
    return () => {
      active = false;
    };
  }, [query, includeArchived, page]);

  const handleOpenPatient = async (patientId: string) => {
    setErrorMsg(null);
    try {
      const detail = await getPatientDetail(patientId);
      setSelectedDetail(detail);
      setEditName(detail.patient.full_name);
      setEditAge(
        detail.patient.age_at_registration !== null
          ? String(detail.patient.age_at_registration)
          : ''
      );
      setEditSex(detail.patient.anatomical_reference);
      setEditingPatient(false);
      setCompareIdx(1);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load patient record.');
    }
  };

  const handleSaveEdit = async () => {
    if (!selectedDetail) return;
    try {
      const updated = await updatePatientDemographics(selectedDetail.patient.id, {
        full_name: editName.trim(),
        age_at_registration: editAge ? Number(editAge) : null,
        anatomical_reference: editSex,
      });
      setSelectedDetail({ ...selectedDetail, patient: updated });
      setEditingPatient(false);
      await reloadRecords();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update patient demographics.');
    }
  };

  const handleArchiveToggle = async (patient: DbPatientRecord) => {
    try {
      const updated = await setPatientArchived(patient.id, !patient.archived_at);
      if (selectedDetail?.patient.id === patient.id) {
        setSelectedDetail({ ...selectedDetail, patient: updated });
      }
      await reloadRecords();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update archive status.');
    }
  };

  const handleConfirmDeleteAssessment = async () => {
    if (!pendingDeleteAssessment || deleting) return;
    setDeleting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await deleteAssessmentRecord(pendingDeleteAssessment.id);
      if (selectedDetail) {
        const refreshed = await getPatientDetail(selectedDetail.patient.id);
        setSelectedDetail(refreshed);
      }
      await reloadRecords();
      setSuccessMsg(`Deleted assessment ${res.assessment_code}. Patient profile and other assessments remain intact.`);
      setPendingDeleteAssessment(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete assessment.');
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmDeletePatient = async () => {
    if (!pendingDeletePatient || deleting) return;
    if (confirmPatientCodeInput.trim() !== pendingDeletePatient.patient_code) {
      setErrorMsg(`Please type the exact Patient ID (${pendingDeletePatient.patient_code}) to confirm.`);
      return;
    }
    setDeleting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await deletePatientRecord(
        pendingDeletePatient.id,
        confirmPatientCodeInput.trim()
      );
      if (selectedDetail?.patient.id === pendingDeletePatient.id) {
        setSelectedDetail(null);
      }
      if (activeDbPatientId === pendingDeletePatient.id) {
        setActiveDbPatientId(null);
      }
      await reloadRecords();
      setSuccessMsg(
        `Permanently deleted patient ${res.patient_code} and ${res.deletedAssessments} linked assessment(s).`
      );
      setPendingDeletePatient(null);
      setConfirmPatientCodeInput('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete patient.');
    } finally {
      setDeleting(false);
    }
  };

  const handleSyncToLive3D = (patient: DbPatientRecord, assessment: DbAssessmentRecord) => {
    saveAssessment({
      id: assessment.id,
      patientName: patient.full_name,
      age: assessment.age_at_assessment ?? patient.age_at_registration ?? 50,
      sex: patient.anatomical_reference,
      heightCm: Number(assessment.height_cm),
      weightKg: Number(assessment.weight_kg),
      bmi: Number(assessment.bmi),
      vitals: {
        systolicBp: assessment.systolic_bp,
        diastolicBp: assessment.diastolic_bp,
        heartRate: assessment.heart_rate_bpm,
        spo2: assessment.spo2_percent,
        respiratoryRate: assessment.respiratory_rate,
        bodyTemp:
          assessment.body_temperature_celsius !== null
            ? Number(assessment.body_temperature_celsius)
            : null,
        bloodGlucose: assessment.blood_glucose !== null ? Number(assessment.blood_glucose) : null,
        glucoseContext: assessment.glucose_context,
        painScore: assessment.pain_score,
        painRegion: assessment.pain_region,
      },
      recordedAt: assessment.recorded_at,
      status: 'active',
      operatorId: assessment.recorded_by ?? undefined,
      source: 'nurse-entry',
      clinicalNotes: assessment.notes,
    });
    setActiveDbPatientId(patient.id);
    setActiveTab('nurse');
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div className="mx-auto max-w-[1560px] space-y-4 px-3 pb-24 pt-4 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#1E88FF]" />
            <h1 className="text-xl font-bold text-white sm:text-2xl">Patient Records</h1>
          </div>
          <p className="text-xs text-slate-400">
            Local SQLite persistent clinical database • Immutable visit assessments
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setActiveDbPatientId(null);
            setActiveTab('nurse');
          }}
          className="carepal-gradient-btn flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-semibold text-white"
        >
          <PlusCircle className="h-4 w-4" />
          New Patient Assessment
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-3 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {selectedDetail ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setSelectedDetail(null)}
              className="flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Patient Records
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveDbPatientId(selectedDetail.patient.id);
                setActiveTab('nurse');
              }}
              className="carepal-gradient-btn flex items-center gap-1.5 rounded-2xl px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Add New Assessment
            </button>
          </div>

          {/* Patient Profile Card */}
          <div className="glass-card rounded-3xl p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  Patient ID: {selectedDetail.patient.patient_code}
                </div>
                <h2 className="mt-0.5 text-lg font-bold text-white">
                  {selectedDetail.patient.full_name}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Age: {selectedDetail.patient.age_at_registration ?? '—'}y • Reference:{' '}
                  {selectedDetail.patient.anatomical_reference} • H/W:{' '}
                  {selectedDetail.patient.height_cm ?? '—'} cm /{' '}
                  {selectedDetail.patient.weight_kg ?? '—'} kg • Registered:{' '}
                  {new Date(selectedDetail.patient.created_at).toLocaleDateString()}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPatient(!editingPatient)}
                  className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void handleArchiveToggle(selectedDetail.patient)}
                  className="flex items-center gap-1 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200"
                >
                  {selectedDetail.patient.archived_at ? (
                    <>
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restore
                    </>
                  ) : (
                    <>
                      <Archive className="h-3.5 w-3.5" />
                      Archive
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmPatientCodeInput('');
                    setPendingDeletePatient(selectedDetail.patient);
                  }}
                  aria-label="Delete Patient"
                  className="flex items-center gap-1 rounded-xl border border-rose-400/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>

            {editingPatient && (
              <div className="mt-3 grid grid-cols-1 gap-2 border-t border-white/10 pt-3 sm:grid-cols-4">
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="rounded-xl border border-white/15 bg-slate-900/80 px-3 py-1.5 text-xs text-white"
                />
                <input
                  type="number"
                  value={editAge}
                  onChange={(e) => setEditAge(e.target.value)}
                  placeholder="Age"
                  className="rounded-xl border border-white/15 bg-slate-900/80 px-3 py-1.5 text-xs text-white"
                />
                <select
                  value={editSex}
                  onChange={(e) => setEditSex(e.target.value as PatientSex)}
                  className="rounded-xl border border-white/15 bg-slate-900/80 px-3 py-1.5 text-xs text-white"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="child">Child</option>
                </select>
                <button
                  type="button"
                  onClick={() => void handleSaveEdit()}
                  className="carepal-gradient-btn rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Save Profile
                </button>
              </div>
            )}
          </div>

          {/* Assessment History */}
          <div className="glass-card rounded-3xl p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">
                Assessment History ({selectedDetail.assessments.length})
              </h3>
              {selectedDetail.assessments.length > 1 && (
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <span>Compare latest with:</span>
                  <select
                    value={compareIdx}
                    onChange={(e) => setCompareIdx(Number(e.target.value))}
                    className="rounded-lg border border-white/15 bg-slate-900/80 px-2 py-1 text-xs text-white"
                  >
                    {selectedDetail.assessments.slice(1).map((a, idx) => (
                      <option key={a.id} value={idx + 1}>
                        {a.assessment_code} ({a.recorded_at.slice(0, 10)})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {selectedDetail.assessments.length === 0 ? (
              <p className="text-xs text-slate-400">No assessments recorded yet for this patient.</p>
            ) : (
              <div className="space-y-2">
                {selectedDetail.assessments.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="font-bold text-white">
                        {a.assessment_code} • {new Date(a.recorded_at).toLocaleString()}
                        {a.recorded_by ? ` • ${a.recorded_by}` : ''}
                      </div>
                      <div className="flex flex-wrap gap-3 text-[11px] text-slate-300">
                        <span>H/W: {a.height_cm}cm / {a.weight_kg}kg (BMI {a.bmi})</span>
                        <span>BP: {a.systolic_bp ?? '—'}/{a.diastolic_bp ?? '—'} mmHg</span>
                        <span>HR: {a.heart_rate_bpm ?? '—'} bpm</span>
                        <span>SpO2: {a.spo2_percent ?? '—'}%</span>
                        <span>RR: {a.respiratory_rate ?? '—'}/min</span>
                        <span>Temp: {a.body_temperature_celsius ?? '—'}°C</span>
                        <span>Glu: {a.blood_glucose ?? '—'} ({a.glucose_context})</span>
                      </div>
                      {a.notes && <p className="text-[11px] text-slate-400">Notes: {a.notes}</p>}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleSyncToLive3D(selectedDetail.patient, a)}
                        className="flex items-center gap-1 rounded-xl border border-[#1E88FF]/40 bg-[#1E88FF]/15 px-2.5 py-1.5 text-[11px] font-semibold text-sky-200 hover:bg-[#1E88FF]/25"
                      >
                        <Activity className="h-3.5 w-3.5" />
                        Live 3D
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteAssessment(a)}
                        aria-label={`Delete Assessment ${a.assessment_code}`}
                        title="Delete Assessment"
                        className="rounded-xl border border-rose-400/25 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Overview Metrics */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="glass-card rounded-2xl p-3.5">
              <div className="text-[11px] text-slate-400">Total Registered Patients</div>
              <div className="mt-1 text-2xl font-bold text-white">{metrics?.totalPatients ?? 0}</div>
            </div>
            <div className="glass-card rounded-2xl p-3.5">
              <div className="text-[11px] text-slate-400">Total Saved Assessments</div>
              <div className="mt-1 text-2xl font-bold text-white">{metrics?.totalAssessments ?? 0}</div>
            </div>
            <div className="glass-card rounded-2xl p-3.5">
              <div className="text-[11px] text-slate-400">Storage Engine</div>
              <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-emerald-300">
                <Database className="h-4 w-4" />
                Local SQLite (Persistent)
              </div>
            </div>
          </div>

          {/* Search & Table */}
          <div className="glass-card space-y-3 rounded-3xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative min-w-0 w-full flex-1 sm:min-w-[220px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search by Patient ID (CP-...) or Name..."
                  className="w-full rounded-2xl border border-white/15 bg-slate-900/80 py-2 pl-8 pr-3 text-xs text-white outline-none focus:border-[#1E88FF]"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={includeArchived}
                  onChange={(e) => {
                    setIncludeArchived(e.target.checked);
                    setPage(1);
                  }}
                  className="accent-[#1E88FF]"
                />
                Show archived
              </label>
            </div>

            {loadingTable ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading patient records...</div>
            ) : rows.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No patient records found in SQLite. Click &ldquo;New Patient Assessment&rdquo; to register a patient.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] uppercase text-slate-400">
                      <th className="py-2 pr-3">Patient ID</th>
                      <th className="py-2 pr-3">Name</th>
                      <th className="py-2 pr-3">Age</th>
                      <th className="py-2 pr-3">H / W</th>
                      <th className="py-2 pr-3">Registered</th>
                      <th className="py-2 pr-3">Latest Assessment</th>
                      <th className="py-2 pr-3">Visits</th>
                      <th className="py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {rows.map((p) => (
                      <tr key={p.id} className="hover:bg-white/[0.03]">
                        <td className="py-2.5 pr-3 font-mono font-semibold text-sky-300">
                          {p.patient_code}
                        </td>
                        <td className="py-2.5 pr-3 font-semibold text-white">
                          {p.full_name}
                          {p.archived_at && (
                            <span className="ml-2 rounded-full bg-amber-500/20 px-2 py-0.5 text-[9px] text-amber-300">
                              Archived
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-300">
                          {p.age_at_registration ?? '—'}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-300">
                          {p.height_cm ?? '—'}cm / {p.weight_kg ?? '—'}kg
                        </td>
                        <td className="py-2.5 pr-3 text-slate-400">
                          {p.created_at.slice(0, 10)}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-300">
                          {p.latest_assessment
                            ? `${p.latest_assessment.recorded_at.slice(0, 10)} • BP ${
                                p.latest_assessment.systolic_bp ?? '—'
                              }/${p.latest_assessment.diastolic_bp ?? '—'}`
                            : 'No assessments'}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-300">{p.assessment_count}</td>
                        <td className="py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleOpenPatient(p.id)}
                              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1E88FF]"
                            >
                              <FolderOpen className="h-3 w-3" />
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmPatientCodeInput('');
                                setPendingDeletePatient(p);
                              }}
                              aria-label={`Delete patient ${p.patient_code}`}
                              title="Delete Patient"
                              className="rounded-xl border border-rose-400/25 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            <div className="flex items-center justify-between border-t border-white/10 pt-2 text-xs text-slate-400">
              <span>
                Page {page} of {totalPages} ({totalCount} total)
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-white/10 bg-white/5 p-1.5 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-white/10 bg-white/5 p-1.5 disabled:opacity-40"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-1.5 text-[10px] text-slate-400">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>
              CarePal Patient Records persists data in a local SQLite database. Educational &amp; local record-keeping tool only.
            </span>
          </div>
        </>
      )}

      {/* Confirmation Modal: Delete Single Assessment */}
      {pendingDeleteAssessment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="glass-card w-full max-w-md space-y-3 rounded-3xl border border-rose-400/40 p-5 shadow-2xl">
            <div className="flex items-center gap-2 text-rose-300">
              <AlertTriangle className="h-5 w-5" />
              <h2 className="text-sm font-bold text-white">Permanently Delete Assessment?</h2>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              You are about to permanently delete assessment{' '}
              <strong className="font-mono text-white">
                {pendingDeleteAssessment.assessment_code}
              </strong>{' '}
              recorded on{' '}
              <strong className="text-white">
                {new Date(pendingDeleteAssessment.recorded_at).toLocaleString()}
              </strong>
              .
            </p>
            <p className="text-[11px] text-slate-400">
              This action permanently deletes only this assessment. The patient profile and all
              other assessment records will remain unchanged.
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setPendingDeleteAssessment(null)}
                className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDeleteAssessment()}
                className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete Assessment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Delete Complete Patient (requires typing exact Patient ID) */}
      {pendingDeletePatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="glass-card w-full max-w-md space-y-3 rounded-3xl border border-rose-500/50 p-5 shadow-2xl">
            <div className="flex items-center gap-2 text-rose-400">
              <AlertTriangle className="h-5 w-5" />
              <h2 className="text-sm font-bold text-white">Permanently Delete Complete Patient?</h2>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3 text-xs">
              <div className="font-mono font-bold text-sky-300">
                {pendingDeletePatient.patient_code}
              </div>
              <div className="mt-0.5 font-semibold text-white">
                {pendingDeletePatient.full_name}
              </div>
            </div>
            <p className="text-xs leading-relaxed text-rose-200">
              Deleting this patient will permanently delete their profile and ALL associated
              assessment records from SQLite. This cannot be undone.
            </p>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-300">
                Type exact Patient ID{' '}
                <strong className="font-mono text-white">{pendingDeletePatient.patient_code}</strong>{' '}
                to confirm:
              </label>
              <input
                type="text"
                value={confirmPatientCodeInput}
                onChange={(e) => setConfirmPatientCodeInput(e.target.value)}
                placeholder={pendingDeletePatient.patient_code}
                className="w-full rounded-xl border border-white/15 bg-slate-900/90 px-3 py-2 font-mono text-xs text-white outline-none focus:border-rose-400"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setPendingDeletePatient(null);
                  setConfirmPatientCodeInput('');
                }}
                className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  deleting ||
                  confirmPatientCodeInput.trim() !== pendingDeletePatient.patient_code
                }
                onClick={() => void handleConfirmDeletePatient()}
                className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {deleting ? 'Deleting...' : 'Permanently Delete Patient'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
