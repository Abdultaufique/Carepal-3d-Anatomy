import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  approveDocumentExtraction,
  createClinicalCase,
  extractClinicalDocument,
  updateClinicalCaseFields,
  uploadClinicalDocuments,
  type ClinicalActorHeaders,
} from '../../services/clinicalCasesService';
import type {
  ClinicalCaseTemplate,
  ClinicalDocumentRecord,
  DocumentExtractionRecord,
  StructuredClinicalExtraction,
} from '../../types/clinicalCases';

interface CreateClinicalCaseModalProps {
  open: boolean;
  templates: ClinicalCaseTemplate[];
  activeDbPatientId: string | null;
  actor: ClinicalActorHeaders;
  onClose: () => void;
  onCaseCreatedAndOpened: (caseId: string) => Promise<void>;
}

type ProcessingStage =
  | 'idle'
  | 'Uploading'
  | 'Reading document'
  | 'Identifying document type'
  | 'Extracting information'
  | 'Preparing case fields'
  | 'Ready for review'
  | 'error';

type FieldStatusBadge =
  | 'Extracted — not verified'
  | 'Needs review'
  | 'Unreadable'
  | 'Missing'
  | 'Manually corrected'
  | 'Human verified';

const BADGE_STYLE: Record<FieldStatusBadge, string> = {
  'Extracted — not verified': 'border-sky-400/35 bg-sky-500/15 text-sky-200',
  'Needs review': 'border-amber-400/40 bg-amber-500/15 text-amber-200',
  Unreadable: 'border-rose-400/40 bg-rose-500/15 text-rose-200',
  Missing: 'border-slate-500/30 bg-slate-800 text-slate-400',
  'Manually corrected': 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200',
  'Human verified': 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
};

function recommendTemplateId(ext: StructuredClinicalExtraction): string {
  const cls = ext.documentClassification.toLowerCase();
  const diag = ext.clinicalHistory.recordedDiagnosis.toLowerCase();
  const targets = ext.anatomicalTargets.map((t) => t.structureName.toLowerCase()).join(' ');
  const combined = `${cls} ${diag} ${targets}`;

  if (combined.includes('dental') || combined.includes('tooth') || combined.includes('cavity') || combined.includes('molar')) {
    return 'dental-cavity';
  }
  if (combined.includes('orthopedic') || combined.includes('fracture') || combined.includes('radius') || combined.includes('femur') || combined.includes('tibia') || combined.includes('cast')) {
    return 'orthopedics-fracture';
  }
  if (combined.includes('lung') || combined.includes('respiratory') || combined.includes('pulmonary')) {
    return 'respiratory';
  }
  if (combined.includes('cardio') || combined.includes('heart')) {
    return 'cardiovascular';
  }
  if (combined.includes('renal') || combined.includes('kidney') || combined.includes('urinary')) {
    return 'renal-urinary';
  }
  if (combined.includes('neuro')) {
    return 'neurology';
  }
  return 'general-medicine';
}

export function CreateClinicalCaseModal({
  open,
  templates,
  activeDbPatientId,
  actor,
  onClose,
  onCaseCreatedAndOpened,
}: CreateClinicalCaseModalProps) {
  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);
  const [selectedPreviewIdx, setSelectedPreviewIdx] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [dragActive, setDragActive] = useState(false);

  const [stage, setStage] = useState<ProcessingStage>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [draftCaseId, setDraftCaseId] = useState<string | null>(null);
  const [uploadedDocs, setUploadedDocs] = useState<ClinicalDocumentRecord[]>([]);
  const [extractionRecord, setExtractionRecord] = useState<DocumentExtractionRecord | null>(null);
  const [workingExtraction, setWorkingExtraction] = useState<StructuredClinicalExtraction | null>(null);

  // Auto-filled editable case fields
  const [selectedTemplateId, setSelectedTemplateId] = useState('general-medicine');
  const [caseTitle, setCaseTitle] = useState('');
  const [patientAlias, setPatientAlias] = useState('');
  const [ageStr, setAgeStr] = useState('');
  const [sex, setSex] = useState<'male' | 'female' | ''>('');
  const [encounterDate, setEncounterDate] = useState('');
  const [affectedBodyPart, setAffectedBodyPart] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [mode, setMode] = useState<'educational_demo' | 'authorized_patient'>('educational_demo');
  const [templateValues, setTemplateValues] = useState<Record<string, string>>({});
  const [fieldStatuses, setFieldStatuses] = useState<Record<string, FieldStatusBadge>>({});
  const [showReviewSplit, setShowReviewSplit] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const previewUrls = useMemo(() => {
    const urls: Record<string, string> = {};
    queuedFiles.forEach((f, idx) => {
      urls[`${f.name}-${idx}`] = URL.createObjectURL(f);
    });
    return urls;
  }, [queuedFiles]);

  useEffect(() => {
    return () => {
      Object.values(previewUrls).forEach((u) => URL.revokeObjectURL(u));
    };
  }, [previewUrls]);

  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId) ?? templates[0] ?? null,
    [templates, selectedTemplateId]
  );

  if (!open) return null;

  const handleAddFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);
    const incoming = Array.from(fileList);
    setQueuedFiles((prev) => [...prev, ...incoming]);
  };

  const handleRemoveFile = (idx: number) => {
    setQueuedFiles((prev) => prev.filter((_, i) => i !== idx));
    setSelectedPreviewIdx(0);
  };

  const populateFromExtraction = (extRec: DocumentExtractionRecord) => {
    const ext = extRec.extraction;
    setExtractionRecord(extRec);
    setWorkingExtraction(structuredClone(ext));

    const recTplId = recommendTemplateId(ext);
    setSelectedTemplateId(recTplId);

    const nextTitle =
      ext.clinicalHistory.recordedDiagnosis ||
      `${ext.documentClassification}${ext.anatomicalTargets[0]?.structureName ? ` — ${ext.anatomicalTargets[0].structureName}` : ''}`;
    setCaseTitle(nextTitle);

    const alias = ext.patientInfo.name || ext.patientInfo.patientId || '';
    setPatientAlias(alias);
    setAgeStr(ext.patientInfo.age !== null ? String(ext.patientInfo.age) : '');
    setSex(ext.patientInfo.sex === 'female' || ext.patientInfo.sex === 'male' ? ext.patientInfo.sex : '');
    setEncounterDate(ext.patientInfo.encounterDate || ext.documentDate || '');
    setDiagnosis(ext.clinicalHistory.recordedDiagnosis || '');

    const bodyParts = ext.anatomicalTargets.map((t) => t.structureName).join(', ');
    setAffectedBodyPart(bodyParts);

    // Populate template-specific fields
    const nextTplVals: Record<string, string> = {};
    if (recTplId === 'orthopedics-fracture') {
      const trt = ext.treatmentsAndProcedures[0];
      nextTplVals.affectedBone = trt?.anatomicalStructure || ext.anatomicalTargets[0]?.structureName || '';
      nextTplVals.laterality = trt?.laterality || ext.anatomicalTargets[0]?.laterality || '';
      nextTplVals.immobilizationMethod = trt?.castDetails ? 'Plaster Cast' : trt?.deviceUsed || '';
      nextTplVals.imagingDate = ext.documentDate || '';
    } else if (recTplId === 'dental-cavity') {
      const trt = ext.treatmentsAndProcedures[0];
      nextTplVals.affectedTooth = trt?.anatomicalStructure || ext.anatomicalTargets[0]?.structureName || '';
      nextTplVals.dentalFinding = ext.clinicalHistory.recordedDiagnosis || '';
      nextTplVals.documentedProcedure = trt?.procedureName || 'Not documented';
    } else if (recTplId === 'general-medicine') {
      nextTplVals.chiefComplaint = ext.clinicalHistory.chiefComplaints[0] || ext.clinicalHistory.symptoms[0] || '';
      nextTplVals.department = ext.patientInfo.department || '';
      nextTplVals.encounterDate = ext.patientInfo.encounterDate || ext.documentDate || '';
    }
    setTemplateValues(nextTplVals);

    const hasUnclear =
      ext.medicationOrders.some((m) => m.confidence === 'low' || m.confidence === 'unreadable') ||
      ext.vitalObservations.some((v) => v.confidence === 'low' || v.confidence === 'unreadable');

    setFieldStatuses({
      caseTitle: nextTitle ? 'Extracted — not verified' : 'Missing',
      patientAlias: alias ? 'Extracted — not verified' : 'Missing',
      age: ext.patientInfo.age !== null ? 'Extracted — not verified' : 'Missing',
      sex: ext.patientInfo.sex ? 'Extracted — not verified' : 'Missing',
      encounterDate: ext.patientInfo.encounterDate || ext.documentDate ? 'Extracted — not verified' : 'Missing',
      affectedBodyPart: bodyParts ? 'Extracted — not verified' : 'Missing',
      diagnosis: ext.clinicalHistory.recordedDiagnosis
        ? hasUnclear
          ? 'Needs review'
          : 'Extracted — not verified'
        : 'Missing',
    });
    setShowReviewSplit(true);
  };

  const handleExtractInformation = async () => {
    if (queuedFiles.length === 0) {
      setErrorMsg('Please upload at least one PDF or image medical record first.');
      return;
    }

    setErrorMsg(null);
    try {
      setStage('Uploading');
      let caseId = draftCaseId;
      if (!caseId) {
        const draft = await createClinicalCase(
          {
            patient_id: activeDbPatientId,
            case_title: caseTitle.trim() || `Uploaded Record (${queuedFiles[0].name})`,
            template_id: selectedTemplateId,
            mode,
          },
          actor
        );
        caseId = draft.id;
        setDraftCaseId(caseId);
      }

      let docs = uploadedDocs;
      if (docs.length === 0) {
        docs = await uploadClinicalDocuments(caseId, queuedFiles, undefined, actor);
        setUploadedDocs(docs);
      }

      setStage('Reading document');
      const primaryDoc = docs[0];
      setStage('Identifying document type');
      setStage('Extracting information');
      const extRec = await extractClinicalDocument(primaryDoc.id, undefined, actor);
      setStage('Preparing case fields');
      populateFromExtraction(extRec);
      setStage('Ready for review');
    } catch (err) {
      setStage('error');
      setErrorMsg(err instanceof Error ? err.message : 'Extraction failed.');
    }
  };

  const markFieldCorrected = (key: string) => {
    setFieldStatuses((prev) => ({
      ...prev,
      [key]: 'Manually corrected',
    }));
  };

  const handleFinish = async (approveImmediately: boolean) => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      let targetCaseId = draftCaseId;
      if (!targetCaseId) {
        const created = await createClinicalCase(
          {
            patient_id: activeDbPatientId,
            patient_alias: patientAlias.trim() || 'Anonymous Alias',
            age: ageStr.trim() ? Number(ageStr) : null,
            sex: sex || null,
            case_title: caseTitle.trim() || 'Untitled Clinical Case',
            template_id: selectedTemplateId,
            affected_body_part: affectedBodyPart.trim(),
            mode,
            template_values: templateValues,
          },
          actor
        );
        targetCaseId = created.id;
      } else {
        await updateClinicalCaseFields(
          targetCaseId,
          {
            case_title: caseTitle.trim() || 'Untitled Clinical Case',
            patient_alias: patientAlias.trim() || 'Anonymous Alias',
            age: ageStr.trim() ? Number(ageStr) : null,
            sex: sex || null,
            template_id: selectedTemplateId,
            affected_body_part: affectedBodyPart.trim(),
            template_values: templateValues,
          },
          actor
        );
      }

      if (approveImmediately && extractionRecord && workingExtraction) {
        await approveDocumentExtraction(extractionRecord.id, workingExtraction, actor);
      }

      await onCaseCreatedAndOpened(targetCaseId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save case.');
    } finally {
      setSubmitting(false);
    }
  };

  const previewFile = queuedFiles[selectedPreviewIdx] ?? null;
  const previewUrl = previewFile ? previewUrls[`${previewFile.name}-${selectedPreviewIdx}`] : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#070E1F] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold text-white sm:text-lg">Create New Clinical Case</h2>
            <p className="text-[11px] text-slate-400">
              Upload-first workflow: Upload Medical Record → Extract Information → Review &amp; Confirm
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* STEP 1 — UPLOAD MEDICAL RECORD */}
          <div className="rounded-2xl border border-cyan-500/25 bg-cyan-950/15 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white">Upload Medical Record</h3>
                <p className="text-xs text-slate-300">
                  Upload a prescription, nursing note, medical report or handwritten record. CarePal will extract available information and prepare your case.
                </p>
              </div>
              <select
                aria-label="Processing mode"
                value={mode}
                onChange={(e) => setMode(e.target.value as 'educational_demo' | 'authorized_patient')}
                className="rounded-xl border border-white/15 bg-slate-900 px-3 py-1.5 text-xs text-slate-200"
              >
                <option value="educational_demo">Educational Demo (Synthetic / De-identified)</option>
                <option value="authorized_patient">Authorized Patient (Approved Provider Only)</option>
              </select>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                handleAddFiles(e.dataTransfer.files);
              }}
              className={`mt-3 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition ${
                dragActive
                  ? 'border-[#1E88FF] bg-[#1E88FF]/10'
                  : 'border-white/20 bg-slate-900/50 hover:border-white/35'
              }`}
            >
              <Upload className="h-7 w-7 text-[#1E88FF]" />
              <p className="mt-2 text-xs font-semibold text-white">
                Drag &amp; drop PDF, JPG, JPEG, PNG, or WEBP files here
              </p>
              <label className="mt-2.5 cursor-pointer rounded-xl bg-[#1E88FF] px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500">
                Browse Files
                <input
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  className="hidden"
                  onChange={(e) => handleAddFiles(e.target.files)}
                />
              </label>
            </div>

            {/* Queued files + Step 2 Extract action */}
            {queuedFiles.length > 0 && (
              <div className="mt-3 space-y-2">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {queuedFiles.map((f, idx) => (
                    <div
                      key={`${f.name}-${idx}`}
                      onClick={() => setSelectedPreviewIdx(idx)}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                        selectedPreviewIdx === idx
                          ? 'border-[#1E88FF] bg-[#1E88FF]/15'
                          : 'border-white/10 bg-slate-900/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 font-semibold text-white">
                          <FileText className="h-3.5 w-3.5 shrink-0 text-[#1E88FF]" />
                          <span className="truncate">{f.name}</span>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {f.type || 'document'} • {(f.size / 1024).toFixed(1)} KB •{' '}
                          {uploadedDocs[idx] ? `Uploaded (${uploadedDocs[idx].processing_status})` : 'Queued'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveFile(idx);
                        }}
                        aria-label="Remove file"
                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* STEP 2 — ANALYZE DOCUMENT */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2 text-xs">
                    {stage !== 'idle' && stage !== 'error' && stage !== 'Ready for review' && (
                      <span className="inline-flex items-center gap-1.5 text-cyan-300">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        {stage}...
                      </span>
                    )}
                    {stage === 'Ready for review' && (
                      <span className="inline-flex items-center gap-1.5 text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Ready for review ({extractionRecord?.provider})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {stage === 'error' && (
                      <button
                        type="button"
                        onClick={() => void handleExtractInformation()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Retry Extraction
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={stage !== 'idle' && stage !== 'error' && stage !== 'Ready for review'}
                      onClick={() => void handleExtractInformation()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E88FF] px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Extract Information
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/15 p-3 text-xs text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* STEP 3 — SIDE-BY-SIDE PREVIEW + AUTO-FILLED CASE FORM */}
          <div className={`grid grid-cols-1 gap-4 ${showReviewSplit && previewUrl ? 'lg:grid-cols-12' : ''}`}>
            {showReviewSplit && previewUrl && previewFile && (
              <div className="flex flex-col rounded-2xl border border-white/12 bg-[#050A17] p-3 lg:col-span-5">
                <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2 text-xs">
                  <span className="truncate font-semibold text-white">{previewFile.name}</span>
                  {previewFile.type.startsWith('image/') && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
                        className="rounded border border-white/15 p-1 text-slate-300"
                      >
                        <ZoomOut className="h-3 w-3" />
                      </button>
                      <span className="text-[10px] text-slate-300">{Math.round(zoom * 100)}%</span>
                      <button
                        type="button"
                        onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
                        className="rounded border border-white/15 p-1 text-slate-300"
                      >
                        <ZoomIn className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
                <div className="flex max-h-[380px] flex-1 items-center justify-center overflow-auto rounded-xl bg-black/40 p-2">
                  {previewFile.type.startsWith('image/') ? (
                    <img
                      src={previewUrl}
                      alt={previewFile.name}
                      style={{ transform: `scale(${zoom})`, transformOrigin: 'center top' }}
                      className="max-h-[360px] object-contain"
                    />
                  ) : (
                    <iframe title={previewFile.name} src={previewUrl} className="h-[360px] w-full border-0" />
                  )}
                </div>
              </div>
            )}

            <div className={`${showReviewSplit && previewUrl ? 'lg:col-span-7' : ''} space-y-3 rounded-2xl border border-white/12 bg-white/[0.02] p-4 text-xs`}>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-200">
                  Case Details (Editable Auto-Fill)
                </h3>
                {workingExtraction && (
                  <span className="rounded-full border border-sky-400/30 bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-sky-200">
                    Type: {workingExtraction.documentClassification}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-slate-300">Case Template</label>
                  <select
                    value={selectedTemplateId}
                    onChange={(e) => {
                      setSelectedTemplateId(e.target.value);
                      setTemplateValues({});
                    }}
                    className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
                  >
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title} (v{t.version})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between gap-1">
                    <label className="text-slate-300">Case Title *</label>
                    {fieldStatuses.caseTitle && (
                      <span className={`rounded border px-1.5 py-0.5 text-[9px] ${BADGE_STYLE[fieldStatuses.caseTitle]}`}>
                        {fieldStatuses.caseTitle}
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={caseTitle}
                    placeholder="Auto-filled after extraction or enter manually"
                    onChange={(e) => {
                      setCaseTitle(e.target.value);
                      markFieldCorrected('caseTitle');
                    }}
                    className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                <div className="sm:col-span-2">
                  <div className="mb-1 flex items-center justify-between gap-1">
                    <label className="text-slate-300">Patient Alias / ID</label>
                    {fieldStatuses.patientAlias && (
                      <span className={`rounded border px-1.5 py-0.5 text-[9px] ${BADGE_STYLE[fieldStatuses.patientAlias]}`}>
                        {fieldStatuses.patientAlias}
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={patientAlias}
                    placeholder="Anonymous Alias"
                    onChange={(e) => {
                      setPatientAlias(e.target.value);
                      markFieldCorrected('patientAlias');
                    }}
                    className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between gap-1">
                    <label className="text-slate-300">Age</label>
                    {fieldStatuses.age && (
                      <span className={`rounded border px-1.5 py-0.5 text-[9px] ${BADGE_STYLE[fieldStatuses.age]}`}>
                        {fieldStatuses.age === 'Missing' ? 'Missing' : 'Extracted'}
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={ageStr}
                    onChange={(e) => {
                      setAgeStr(e.target.value);
                      markFieldCorrected('age');
                    }}
                    className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-slate-300">Sex</label>
                  <select
                    value={sex}
                    onChange={(e) => {
                      setSex(e.target.value as 'male' | 'female' | '');
                      markFieldCorrected('sex');
                    }}
                    className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
                  >
                    <option value="">Not documented</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <div className="mb-1 flex items-center justify-between gap-1">
                    <label className="text-slate-300">Affected Body Part / Anatomy</label>
                    {fieldStatuses.affectedBodyPart && (
                      <span className={`rounded border px-1.5 py-0.5 text-[9px] ${BADGE_STYLE[fieldStatuses.affectedBodyPart]}`}>
                        {fieldStatuses.affectedBodyPart}
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={affectedBodyPart}
                    placeholder="e.g. Left Radius, Tooth 36, Right Lung"
                    onChange={(e) => {
                      setAffectedBodyPart(e.target.value);
                      markFieldCorrected('affectedBodyPart');
                    }}
                    className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-slate-300">Encounter Date</label>
                  <input
                    type="text"
                    value={encounterDate}
                    placeholder="YYYY-MM-DD"
                    onChange={(e) => {
                      setEncounterDate(e.target.value);
                      markFieldCorrected('encounterDate');
                    }}
                    className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
              </div>

              {diagnosis && (
                <div>
                  <div className="mb-1 flex items-center justify-between gap-1">
                    <label className="text-slate-300">Diagnosis as Written</label>
                    {fieldStatuses.diagnosis && (
                      <span className={`rounded border px-1.5 py-0.5 text-[9px] ${BADGE_STYLE[fieldStatuses.diagnosis]}`}>
                        {fieldStatuses.diagnosis}
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={diagnosis}
                    onChange={(e) => {
                      setDiagnosis(e.target.value);
                      markFieldCorrected('diagnosis');
                    }}
                    className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
                  />
                </div>
              )}

              {/* Template-specific fields */}
              {activeTemplate && activeTemplate.fields.length > 0 && (
                <div className="grid grid-cols-1 gap-2 border-t border-white/10 pt-2.5 sm:grid-cols-2">
                  {activeTemplate.fields.map((f) => (
                    <div key={f.key}>
                      <label className="mb-1 block text-slate-300">
                        {f.label} {f.required ? '*' : '(opt.)'}
                      </label>
                      {f.type === 'select' ? (
                        <select
                          value={templateValues[f.key] ?? ''}
                          onChange={(e) =>
                            setTemplateValues((prev) => ({ ...prev, [f.key]: e.target.value }))
                          }
                          className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
                        >
                          <option value="">Select...</option>
                          {f.options?.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
                          placeholder={f.placeholder}
                          value={templateValues[f.key] ?? ''}
                          onChange={(e) =>
                            setTemplateValues((prev) => ({ ...prev, [f.key]: e.target.value }))
                          }
                          className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-white"
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* STEP 4 — REVIEW & CREATE FOOTER */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-5 py-3.5 text-xs">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-slate-300 hover:bg-white/10"
          >
            Cancel
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {workingExtraction && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleFinish(false)}
                className="rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3.5 py-2 font-semibold text-cyan-200 hover:bg-cyan-500/25"
              >
                Edit Extracted Information
              </button>
            )}
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleFinish(false)}
              className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 font-semibold text-slate-200 hover:bg-white/10"
            >
              Save as Draft
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleFinish(Boolean(workingExtraction))}
              className="rounded-xl bg-[#1E88FF] px-4 py-2 font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Create & Open Case'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
