import { apiUrl } from '../../services/apiBase';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Eye,
  FileText,
  HelpCircle,
  Sparkles,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useState } from 'react';
import {
  DOCUMENT_CLASSIFICATIONS,
  type ClinicalDocumentRecord,
  type DocumentClassification,
  type DocumentExtractionRecord,
  type ExtractionConfidence,
  type FieldVerificationStatus,
  type StructuredClinicalExtraction,
} from '../../types/clinicalCases';
import {
  approveDocumentExtraction,
  classifyClinicalDocument,
  deleteClinicalDocument,
  extractClinicalDocument,
  uploadClinicalDocuments,
  type ClinicalActorHeaders,
} from '../../services/clinicalCasesService';

interface DocumentUploadAndReviewProps {
  caseId: string;
  caseMode: 'educational_demo' | 'authorized_patient';
  documents: ClinicalDocumentRecord[];
  extractions: DocumentExtractionRecord[];
  actor: ClinicalActorHeaders;
  providerStatus: {
    geminiDemoEnabled: boolean;
    allowRealPatientGemini: boolean;
    geminiModel: string;
    geminiKeyConfigured: boolean;
    activeDefaultProvider: string;
  } | null;
  onRefresh: () => Promise<void>;
}

const CONFIDENCE_STYLES: Record<ExtractionConfidence, string> = {
  high: 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200',
  medium: 'border-sky-400/30 bg-sky-500/15 text-sky-200',
  low: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
  unreadable: 'border-rose-400/40 bg-rose-500/15 text-rose-200',
  missing: 'border-slate-500/30 bg-slate-700/30 text-slate-300',
};

export function DocumentUploadAndReview({
  caseId,
  caseMode,
  documents,
  extractions,
  actor,
  providerStatus,
  onRefresh,
}: DocumentUploadAndReviewProps) {
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [extractingId, setExtractingId] = useState<string | null>(null);
  const [approving, setApproving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(documents[0]?.id ?? null);
  const [zoom, setZoom] = useState(1);
  const [draftExtraction, setDraftExtraction] = useState<StructuredClinicalExtraction | null>(null);
  const [activeExtId, setActiveExtId] = useState<string | null>(null);

  const activeDoc = documents.find((d) => d.id === selectedDocId) ?? documents[0] ?? null;
  const activeExtRecord = activeDoc
    ? extractions.find((e) => e.document_id === activeDoc.id) ?? null
    : null;

  const workingExtraction =
    activeExtRecord && activeExtId === activeExtRecord.id && draftExtraction
      ? draftExtraction
      : activeExtRecord?.extraction ?? null;

  const startEditingExtraction = (rec: DocumentExtractionRecord) => {
    setActiveExtId(rec.id);
    setDraftExtraction(structuredClone(rec.extraction));
  };

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);
    setUploading(true);
    try {
      const uploaded = await uploadClinicalDocuments(caseId, Array.from(fileList), undefined, actor);
      if (uploaded[0]) setSelectedDocId(uploaded[0].id);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleExtract = async (doc: ClinicalDocumentRecord, providerChoice?: 'gemini' | 'mock') => {
    setErrorMsg(null);
    setExtractingId(doc.id);
    try {
      const ext = await extractClinicalDocument(doc.id, { provider: providerChoice }, actor);
      setSelectedDocId(doc.id);
      setActiveExtId(ext.id);
      setDraftExtraction(structuredClone(ext.extraction));
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Extraction failed.');
    } finally {
      setExtractingId(null);
    }
  };

  const handleApprove = async () => {
    if (!activeExtRecord || !workingExtraction) return;
    setErrorMsg(null);
    setApproving(true);
    try {
      await approveDocumentExtraction(activeExtRecord.id, workingExtraction, actor);
      setDraftExtraction(null);
      setActiveExtId(null);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Approval failed.');
    } finally {
      setApproving(false);
    }
  };

  const updateVitalStatus = (idx: number, status: FieldVerificationStatus, newValue?: string) => {
    if (!workingExtraction || !activeExtRecord) return;
    const copy = structuredClone(workingExtraction);
    const item = copy.vitalObservations[idx];
    if (!item) return;
    item.verificationStatus = status;
    if (newValue !== undefined) {
      item.rawValue = newValue;
      item.normalizedValue = newValue;
    }
    setActiveExtId(activeExtRecord.id);
    setDraftExtraction(copy);
  };

  const updateMedOrderStatus = (
    idx: number,
    status: FieldVerificationStatus,
    patch?: { medicationName?: string; dose?: string; unit?: string }
  ) => {
    if (!workingExtraction || !activeExtRecord) return;
    const copy = structuredClone(workingExtraction);
    const item = copy.medicationOrders[idx];
    if (!item) return;
    item.verificationStatus = status;
    if (patch?.medicationName !== undefined) item.medicationName = patch.medicationName;
    if (patch?.dose !== undefined) item.dose = patch.dose;
    if (patch?.unit !== undefined) item.unit = patch.unit;
    setActiveExtId(activeExtRecord.id);
    setDraftExtraction(copy);
  };

  return (
    <div className="space-y-4">
      {/* Minimum Data Collection & Trust Banner */}
      <div className="rounded-2xl border border-sky-400/25 bg-sky-950/25 p-3 text-xs text-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-semibold text-sky-200">
            Document Privacy &amp; Extraction Scope (
            {caseMode === 'educational_demo' ? 'Educational Demo Mode' : 'Authorized Patient Mode'})
          </div>
          {providerStatus && (
            <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] text-slate-300">
              Provider: {providerStatus.activeDefaultProvider} ({providerStatus.geminiModel})
            </span>
          )}
        </div>
        <p className="mt-1 text-[11px] text-slate-300">
          Uploaded files are stored in protected server-side storage outside public static assets. Only authorized case members can view attachments. Extracted fields require explicit human review before saving to the clinical record.
        </p>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/15 p-3 text-xs text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Drag & Drop Uploader */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition ${
          dragActive
            ? 'border-[#1E88FF] bg-[#1E88FF]/10'
            : 'border-white/15 bg-white/[0.02] hover:border-white/30'
        }`}
      >
        <Upload className="h-6 w-6 text-[#1E88FF]" />
        <p className="mt-2 text-xs font-semibold text-white">
          Drag &amp; drop medical records here, or browse files
        </p>
        <p className="mt-0.5 text-[11px] text-slate-400">
          Supported: PDF, JPG, JPEG, PNG, WEBP, DOCX • Max 15 MB per file • Duplicate detection active
        </p>
        <label className="mt-3 cursor-pointer rounded-xl bg-[#1E88FF] px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500">
          {uploading ? 'Uploading...' : 'Browse Files'}
          <input
            type="file"
            multiple
            accept=".pdf,.jpg,.jpeg,.png,.webp,.docx"
            className="hidden"
            disabled={uploading}
            onChange={(e) => void handleFiles(e.target.files)}
          />
        </label>
      </div>

      {/* Uploaded Documents List */}
      {documents.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Uploaded Documents ({documents.length})
          </h3>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {documents.map((doc) => {
              const isSel = activeDoc?.id === doc.id;
              return (
                <div
                  key={doc.id}
                  onClick={() => setSelectedDocId(doc.id)}
                  className={`cursor-pointer rounded-2xl border p-3 transition ${
                    isSel
                      ? 'border-[#1E88FF] bg-[#1E88FF]/10'
                      : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                        <FileText className="h-3.5 w-3.5 shrink-0 text-[#1E88FF]" />
                        <span className="truncate">{doc.original_filename}</span>
                      </div>
                      <div className="mt-1 text-[10px] text-slate-400">
                        {(doc.file_size_bytes / 1024).toFixed(1)} KB • Status: {doc.processing_status}
                      </div>
                    </div>
                    <button
                      type="button"
                      title="Delete uploaded file"
                      onClick={(e) => {
                        e.stopPropagation();
                        void deleteClinicalDocument(doc.id, actor).then(onRefresh);
                      }}
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <select
                      aria-label="Document classification"
                      value={doc.document_type}
                      onChange={(e) =>
                        void classifyClinicalDocument(
                          doc.id,
                          e.target.value as DocumentClassification,
                          actor
                        ).then(onRefresh)
                      }
                      className="min-w-0 flex-1 rounded-lg border border-white/15 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 outline-none"
                    >
                      {DOCUMENT_CLASSIFICATIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={extractingId === doc.id}
                      onClick={() => void handleExtract(doc)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#1E88FF] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
                    >
                      <Sparkles className="h-3 w-3" />
                      {extractingId === doc.id ? 'Extracting...' : 'Extract'}
                    </button>
                    {providerStatus?.geminiKeyConfigured && (
                      <button
                        type="button"
                        disabled={extractingId === doc.id}
                        onClick={() => void handleExtract(doc, 'mock')}
                        className="rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[10px] text-slate-300 hover:bg-white/10"
                      >
                        Demo Mock
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Side-by-side Document Review Workspace */}
      {activeDoc && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* LEFT: Protected Original Document Viewer */}
          <div className="flex flex-col rounded-2xl border border-white/12 bg-[#060D1F] p-3 lg:col-span-5">
            <div className="mb-2 flex items-center justify-between gap-2 border-b border-white/10 pb-2">
              <div className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-white">
                <Eye className="h-3.5 w-3.5 shrink-0 text-[#1E88FF]" />
                <span className="truncate">{activeDoc.original_filename}</span>
              </div>
              {activeDoc.mime_type.startsWith('image/') && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
                    className="rounded-lg border border-white/15 p-1 text-slate-300 hover:bg-white/10"
                    aria-label="Zoom out"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="text-[10px] text-slate-300">{Math.round(zoom * 100)}%</span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
                    className="rounded-lg border border-white/15 p-1 text-slate-300 hover:bg-white/10"
                    aria-label="Zoom in"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
            <div className="flex min-h-[280px] flex-1 items-center justify-center overflow-auto rounded-xl bg-black/40 p-2">
              {activeDoc.mime_type.startsWith('image/') ? (
                <img
                  src={apiUrl(`/api/clinical-cases/documents/${encodeURIComponent(activeDoc.id)}/content`)}
                  alt={activeDoc.original_filename}
                  style={{ transform: `scale(${zoom})`, transformOrigin: 'center top' }}
                  className="max-h-[420px] rounded object-contain transition-transform"
                />
              ) : activeDoc.mime_type === 'application/pdf' ? (
                <iframe
                  title={activeDoc.original_filename}
                  src={apiUrl(`/api/clinical-cases/documents/${encodeURIComponent(activeDoc.id)}/content`)}
                  className="h-[420px] w-full rounded border-0"
                />
              ) : (
                <div className="text-center text-xs text-slate-400">
                  Original file preserved securely ({activeDoc.mime_type}).
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Structured Extraction Review */}
          <div className="flex flex-col rounded-2xl border border-white/12 bg-[#070E1F] p-3 lg:col-span-7">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
              <div>
                <div className="text-xs font-bold text-white">Structured Extraction Review</div>
                <div className="text-[10px] text-slate-400">
                  {activeExtRecord
                    ? `${activeExtRecord.provider} • ${activeExtRecord.schema_version} • Review: ${activeExtRecord.review_status}`
                    : 'Run Extract to parse this document'}
                </div>
              </div>
              {activeExtRecord && workingExtraction && (
                <div className="flex items-center gap-2">
                  {activeExtId !== activeExtRecord.id && (
                    <button
                      type="button"
                      onClick={() => startEditingExtraction(activeExtRecord)}
                      className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
                    >
                      Edit / Review
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={approving}
                    onClick={() => void handleApprove()}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {approving ? 'Saving...' : 'Approve & Save Verified'}
                  </button>
                </div>
              )}
            </div>

            {!workingExtraction ? (
              <div className="flex flex-1 flex-col items-center justify-center py-10 text-center text-xs text-slate-400">
                Click <span className="mx-1 font-semibold text-white">Extract</span> on the selected document to classify and review structured medical fields.
              </div>
            ) : (
              <div className="max-h-[440px] space-y-3 overflow-y-auto pr-1 text-xs">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                  <div className="text-[11px] font-semibold text-cyan-200">
                    Classification: {workingExtraction.documentClassification}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-300">
                    Diagnosis: {workingExtraction.clinicalHistory.recordedDiagnosis || 'Not documented'}
                  </div>
                </div>

                {/* Vital Observations Review */}
                {workingExtraction.vitalObservations.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                      Vital Observations ({workingExtraction.vitalObservations.length})
                    </div>
                    {workingExtraction.vitalObservations.map((v, idx) => (
                      <div
                        key={v.id}
                        className="rounded-xl border border-white/10 bg-slate-900/60 p-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-white">
                            {v.observationType}: {v.rawValue} {v.unit}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${CONFIDENCE_STYLES[v.confidence]}`}
                          >
                            {v.confidence} • {v.verificationStatus}
                          </span>
                        </div>
                        <div className="mt-1 text-[10px] text-slate-400">
                          {v.observedDate} {v.observedTime} • Page {v.sourcePage} • &ldquo;{v.sourceSnippet}&rdquo;
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1">
                          <button
                            type="button"
                            onClick={() => updateVitalStatus(idx, 'verified')}
                            className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] text-emerald-200 hover:bg-emerald-500/30"
                          >
                            <Check className="h-3 w-3" /> Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const corrected = window.prompt(
                                `Correct ${v.observationType} value:`,
                                v.rawValue
                              );
                              if (corrected !== null) updateVitalStatus(idx, 'corrected', corrected);
                            }}
                            className="rounded bg-sky-500/20 px-2 py-0.5 text-[10px] text-sky-200 hover:bg-sky-500/30"
                          >
                            Correct
                          </button>
                          <button
                            type="button"
                            onClick={() => updateVitalStatus(idx, 'rejected')}
                            className="inline-flex items-center gap-1 rounded bg-rose-500/20 px-2 py-0.5 text-[10px] text-rose-200 hover:bg-rose-500/30"
                          >
                            <X className="h-3 w-3" /> Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Medication Orders Review (never silently accept low/unreadable!) */}
                {workingExtraction.medicationOrders.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                      Medication Orders / Prescriptions ({workingExtraction.medicationOrders.length})
                    </div>
                    {workingExtraction.medicationOrders.map((m, idx) => (
                      <div
                        key={m.id}
                        className="rounded-xl border border-amber-400/25 bg-amber-950/20 p-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-white">
                            {m.medicationName} {m.dose} {m.unit} ({m.route})
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${CONFIDENCE_STYLES[m.confidence]}`}
                          >
                            {m.confidence} • {m.verificationStatus}
                          </span>
                        </div>
                        <div className="mt-1 text-[10px] text-slate-300">
                          Page {m.sourcePage} • &ldquo;{m.sourceSnippet}&rdquo;
                        </div>
                        {(m.confidence === 'low' || m.confidence === 'unreadable') &&
                          m.verificationStatus !== 'corrected' &&
                          m.verificationStatus !== 'verified' &&
                          m.verificationStatus !== 'rejected' && (
                            <div className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-amber-300">
                              <HelpCircle className="h-3 w-3" />
                              Explicit manual correction or verification required before approval.
                            </div>
                          )}
                        <div className="mt-2 flex flex-wrap gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              const name = window.prompt('Medication Name:', m.medicationName);
                              const dose = window.prompt('Dose (number):', m.dose);
                              const unit = window.prompt('Unit (e.g. mg):', m.unit || 'mg');
                              if (name !== null && dose !== null && unit !== null) {
                                updateMedOrderStatus(idx, 'corrected', {
                                  medicationName: name,
                                  dose,
                                  unit,
                                });
                              }
                            }}
                            className="rounded bg-sky-500/20 px-2 py-0.5 text-[10px] text-sky-200 hover:bg-sky-500/30"
                          >
                            Correct Medication
                          </button>
                          <button
                            type="button"
                            onClick={() => updateMedOrderStatus(idx, 'rejected')}
                            className="rounded bg-rose-500/20 px-2 py-0.5 text-[10px] text-rose-200 hover:bg-rose-500/30"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Nursing Observations & Administrations Summary */}
                {workingExtraction.nursingObservations.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                      Nursing Observations ({workingExtraction.nursingObservations.length})
                    </div>
                    {workingExtraction.nursingObservations.map((n) => (
                      <div key={n.id} className="rounded-xl border border-white/10 bg-slate-900/50 p-2 text-[11px] text-slate-200">
                        <span className="font-semibold text-cyan-200">
                          {n.observedDate} {n.observedTime} • {n.observationType}:
                        </span>{' '}
                        {n.summary}
                      </div>
                    ))}
                  </div>
                )}

                {workingExtraction.medicationAdministrations.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                      Medication Administrations ({workingExtraction.medicationAdministrations.length})
                    </div>
                    {workingExtraction.medicationAdministrations.map((a) => (
                      <div key={a.id} className="rounded-xl border border-white/10 bg-slate-900/50 p-2 text-[11px] text-slate-200">
                        <span className="font-semibold text-emerald-300">{a.administrationStatus}</span> •{' '}
                        {a.medicationName} {a.dose} {a.unit} ({a.route}) at {a.administeredDate} {a.administeredTime}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
