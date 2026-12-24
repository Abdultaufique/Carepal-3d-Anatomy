import { apiUrl } from './apiBase';
import type {
  CaseShareRecord,
  ClinicalCaseDetailBundle,
  ClinicalCaseRecord,
  ClinicalCaseTemplate,
  ClinicalDocumentRecord,
  ClinicalObservationRecord,
  ClinicalRole,
  DocumentClassification,
  DocumentExtractionRecord,
  StructuredClinicalExtraction,
} from '../types/clinicalCases';

export interface ClinicalActorHeaders {
  userId: string;
  role: ClinicalRole;
}

const DEFAULT_ACTOR: ClinicalActorHeaders = {
  userId: 'demo-clinician',
  role: 'Treating Clinician',
};

function buildHeaders(actor: ClinicalActorHeaders = DEFAULT_ACTOR, json = true): HeadersInit {
  const h: Record<string, string> = {
    'x-carepal-user-id': actor.userId,
    'x-carepal-role': actor.role,
  };
  if (json) h['Content-Type'] = 'application/json';
  return h;
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`API unavailable (received ${res.status} non-JSON response).`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function getExtractionProviderStatus() {
  const res = await fetch(apiUrl('/api/clinical-extraction/status'));
  return parseJsonOrThrow<{
    geminiDemoEnabled: boolean;
    allowRealPatientGemini: boolean;
    geminiModel: string;
    geminiKeyConfigured: boolean;
    activeDefaultProvider: string;
  }>(res);
}

export async function listClinicalTemplates(): Promise<ClinicalCaseTemplate[]> {
  const res = await fetch(apiUrl('/api/clinical-templates'));
  const data = await parseJsonOrThrow<{ templates: ClinicalCaseTemplate[] }>(res);
  return data.templates;
}

export async function saveClinicalTemplateVersion(
  template: Omit<ClinicalCaseTemplate, 'version'>,
  actor: ClinicalActorHeaders = DEFAULT_ACTOR
): Promise<ClinicalCaseTemplate> {
  const res = await fetch(apiUrl('/api/clinical-templates'), {
    method: 'POST',
    headers: buildHeaders(actor),
    body: JSON.stringify(template),
  });
  const data = await parseJsonOrThrow<{ template: ClinicalCaseTemplate }>(res);
  return data.template;
}

export async function listClinicalCases(
  filters?: { query?: string; status?: string; category?: string },
  actor: ClinicalActorHeaders = DEFAULT_ACTOR
): Promise<ClinicalCaseRecord[]> {
  const params = new URLSearchParams();
  if (filters?.query) params.set('query', filters.query);
  if (filters?.status) params.set('status', filters.status);
  if (filters?.category) params.set('category', filters.category);
  const res = await fetch(apiUrl(`/api/clinical-cases?${params.toString()}`), {
    headers: buildHeaders(actor, false),
  });
  const data = await parseJsonOrThrow<{ cases: ClinicalCaseRecord[] }>(res);
  return data.cases;
}

export async function createClinicalCase(
  payload: {
    patient_id?: string | null;
    patient_alias?: string;
    patient_name?: string;
    age?: number | null;
    sex?: 'male' | 'female' | 'child' | null;
    case_title: string;
    template_id: string;
    affected_body_part?: string;
    mode?: 'educational_demo' | 'authorized_patient';
    template_values?: Record<string, string | number>;
  },
  actor: ClinicalActorHeaders = DEFAULT_ACTOR
): Promise<ClinicalCaseRecord> {
  const res = await fetch(apiUrl('/api/clinical-cases'), {
    method: 'POST',
    headers: buildHeaders(actor),
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ caseRecord: ClinicalCaseRecord }>(res);
  return data.caseRecord;
}

export async function getClinicalCaseBundle(
  caseId: string,
  actor: ClinicalActorHeaders = DEFAULT_ACTOR
): Promise<ClinicalCaseDetailBundle> {
  const res = await fetch(apiUrl(`/api/clinical-cases/${encodeURIComponent(caseId)}`), {
    headers: buildHeaders(actor, false),
  });
  return parseJsonOrThrow<ClinicalCaseDetailBundle>(res);
}

export async function updateClinicalCaseFields(
  caseId: string,
  patch: {
    case_title?: string;
    patient_alias?: string;
    age?: number | null;
    sex?: 'male' | 'female' | 'child' | null;
    template_id?: string;
    affected_body_part?: string;
    template_values?: Record<string, string | number>;
  },
  actor: ClinicalActorHeaders = DEFAULT_ACTOR
): Promise<ClinicalCaseRecord> {
  const res = await fetch(apiUrl(`/api/clinical-cases/${encodeURIComponent(caseId)}`), {
    method: 'PATCH',
    headers: buildHeaders(actor),
    body: JSON.stringify(patch),
  });
  const data = await parseJsonOrThrow<{ caseRecord: ClinicalCaseRecord }>(res);
  return data.caseRecord;
}

export async function uploadClinicalDocuments(
  caseId: string,
  files: File[],
  documentType?: DocumentClassification,
  actor: ClinicalActorHeaders = DEFAULT_ACTOR
): Promise<ClinicalDocumentRecord[]> {
  const form = new FormData();
  for (const f of files) {
    form.append('files', f);
  }
  if (documentType) {
    form.append('documentType', documentType);
  }
  const res = await fetch(apiUrl(`/api/clinical-cases/${encodeURIComponent(caseId)}/documents`), {
    method: 'POST',
    headers: buildHeaders(actor, false),
    body: form,
  });
  const data = await parseJsonOrThrow<{ documents: ClinicalDocumentRecord[] }>(res);
  return data.documents;
}

export async function deleteClinicalDocument(
  docId: string,
  actor: ClinicalActorHeaders = DEFAULT_ACTOR
): Promise<void> {
  const res = await fetch(apiUrl(`/api/clinical-cases/documents/${encodeURIComponent(docId)}`), {
    method: 'DELETE',
    headers: buildHeaders(actor, false),
  });
  await parseJsonOrThrow<{ deleted: boolean }>(res);
}

export async function classifyClinicalDocument(
  docId: string,
  documentType: DocumentClassification,
  actor: ClinicalActorHeaders = DEFAULT_ACTOR
): Promise<ClinicalDocumentRecord> {
  const res = await fetch(apiUrl(`/api/clinical-cases/documents/${encodeURIComponent(docId)}/classify`), {
    method: 'PATCH',
    headers: buildHeaders(actor),
    body: JSON.stringify({ documentType }),
  });
  const data = await parseJsonOrThrow<{ document: ClinicalDocumentRecord }>(res);
  return data.document;
}

export async function extractClinicalDocument(
  docId: string,
  options?: { provider?: 'gemini' | 'mock' | 'approved'; syntheticTextHint?: string },
  actor: ClinicalActorHeaders = DEFAULT_ACTOR
): Promise<DocumentExtractionRecord> {
  const res = await fetch(apiUrl(`/api/clinical-cases/documents/${encodeURIComponent(docId)}/extract`), {
    method: 'POST',
    headers: buildHeaders(actor),
    body: JSON.stringify(options ?? {}),
  });
  const data = await parseJsonOrThrow<{ extractionRecord: DocumentExtractionRecord }>(res);
  return data.extractionRecord;
}

export async function approveDocumentExtraction(
  extId: string,
  extraction: StructuredClinicalExtraction,
  actor: ClinicalActorHeaders = DEFAULT_ACTOR
): Promise<ClinicalCaseDetailBundle> {
  const res = await fetch(apiUrl(`/api/clinical-cases/extractions/${encodeURIComponent(extId)}/approve`), {
    method: 'POST',
    headers: buildHeaders(actor),
    body: JSON.stringify({ extraction }),
  });
  return parseJsonOrThrow<ClinicalCaseDetailBundle>(res);
}

export async function addManualObservation(
  caseId: string,
  payload: {
    observation_category: 'vital' | 'nursing';
    observation_type: string;
    raw_value: string;
    unit?: string;
    observed_date: string;
    observed_time: string;
  },
  actor: ClinicalActorHeaders = DEFAULT_ACTOR
): Promise<ClinicalObservationRecord> {
  const res = await fetch(apiUrl(`/api/clinical-cases/${encodeURIComponent(caseId)}/observations`), {
    method: 'POST',
    headers: buildHeaders(actor),
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ observation: ClinicalObservationRecord }>(res);
  return data.observation;
}

export async function shareClinicalCase(
  caseId: string,
  payload: { user_id: string; user_label: string; role: ClinicalRole; consent_documented: boolean },
  actor: ClinicalActorHeaders = DEFAULT_ACTOR
): Promise<CaseShareRecord> {
  const res = await fetch(apiUrl(`/api/clinical-cases/${encodeURIComponent(caseId)}/shares`), {
    method: 'POST',
    headers: buildHeaders(actor),
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ share: CaseShareRecord }>(res);
  return data.share;
}

export async function revokeClinicalCaseShare(
  caseId: string,
  shareId: string,
  actor: ClinicalActorHeaders = DEFAULT_ACTOR
): Promise<void> {
  const res = await fetch(
    apiUrl(`/api/clinical-cases/${encodeURIComponent(caseId)}/shares/${encodeURIComponent(shareId)}`),
    {
      method: 'DELETE',
      headers: buildHeaders(actor, false),
    }
  );
  await parseJsonOrThrow<{ revoked: boolean }>(res);
}
