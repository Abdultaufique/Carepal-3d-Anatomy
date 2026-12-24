import { apiUrl } from './apiBase';
import type { PatientSex } from '../types';
import type { GlucoseContext, PainRegion } from '../types/assessment';

export interface DbPatientRecord {
  id: string;
  patient_code: string;
  full_name: string;
  date_of_birth: string | null;
  age_at_registration: number | null;
  anatomical_reference: PatientSex;
  height_cm: number | null;
  weight_kg: number | null;
  contact_information: string | null;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
}

export interface DbAssessmentRecord {
  id: string;
  patient_id: string;
  assessment_code: string;
  recorded_at: string;
  recorded_by: string | null;
  age_at_assessment: number | null;
  height_cm: number;
  weight_kg: number;
  bmi: number;
  systolic_bp: number | null;
  diastolic_bp: number | null;
  heart_rate_bpm: number | null;
  spo2_percent: number | null;
  respiratory_rate: number | null;
  body_temperature_celsius: number | null;
  blood_glucose: number | null;
  glucose_context: GlucoseContext;
  pain_score: number | null;
  pain_region: PainRegion;
  notes: string;
  anatomy_config_json?: string | null;
  created_at: string;
}

export interface PatientWithLatestAssessment extends DbPatientRecord {
  assessment_count: number;
  latest_assessment: DbAssessmentRecord | null;
}

export interface DashboardMetrics {
  totalPatients: number;
  totalAssessments: number;
  recentPatients: DbPatientRecord[];
  recentAssessments: DbAssessmentRecord[];
}

async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(apiUrl(url), {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`API unavailable (received ${res.status} non-JSON response).`);
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return body as T;
}

export async function checkApiHealth(): Promise<{ ok: boolean; database: string }> {
  return apiRequest('/api/health');
}

export async function fetchDashboardMetrics(): Promise<DashboardMetrics> {
  return apiRequest('/api/metrics');
}

export async function searchPatients(params: {
  query: string;
  includeArchived: boolean;
  page: number;
  pageSize: number;
}): Promise<{ rows: PatientWithLatestAssessment[]; totalCount: number }> {
  const sp = new URLSearchParams({
    query: params.query,
    includeArchived: String(params.includeArchived),
    page: String(params.page),
    pageSize: String(params.pageSize),
  });
  return apiRequest(`/api/patients?${sp.toString()}`);
}

export async function getPatientDetail(patientId: string): Promise<{
  patient: DbPatientRecord;
  assessments: DbAssessmentRecord[];
}> {
  return apiRequest(`/api/patients/${encodeURIComponent(patientId)}`);
}

export async function createPatientRecord(input: {
  fullName: string;
  age: number | null;
  dateOfBirth?: string | null;
  anatomicalReference: PatientSex;
  heightCm?: number | null;
  weightKg?: number | null;
  contactInformation?: string | null;
}): Promise<DbPatientRecord> {
  return apiRequest('/api/patients', {
    method: 'POST',
    body: JSON.stringify({
      full_name: input.fullName.trim(),
      age_at_registration: input.age,
      date_of_birth: input.dateOfBirth ?? null,
      anatomical_reference: input.anatomicalReference,
      height_cm: input.heightCm ?? null,
      weight_kg: input.weightKg ?? null,
      contact_information: input.contactInformation ?? null,
    }),
  });
}

export async function updatePatientDemographics(
  patientId: string,
  patch: {
    full_name?: string;
    age_at_registration?: number | null;
    anatomical_reference?: PatientSex;
    height_cm?: number | null;
    weight_kg?: number | null;
    contact_information?: string | null;
  }
): Promise<DbPatientRecord> {
  return apiRequest(`/api/patients/${encodeURIComponent(patientId)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function setPatientArchived(
  patientId: string,
  archived: boolean
): Promise<DbPatientRecord> {
  return apiRequest(`/api/patients/${encodeURIComponent(patientId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ archived_at: archived ? new Date().toISOString() : null }),
  });
}

export async function createAssessmentRecord(input: {
  patientId: string;
  recordedBy?: string | null;
  ageAtAssessment: number | null;
  heightCm: number;
  weightKg: number;
  systolicBp: number | null;
  diastolicBp: number | null;
  heartRate: number | null;
  spo2: number | null;
  respiratoryRate: number | null;
  bodyTemp: number | null;
  bloodGlucose: number | null;
  glucoseContext: GlucoseContext;
  painScore: number | null;
  painRegion: PainRegion;
  notes: string;
  anatomyConfigJson?: string | null;
}): Promise<DbAssessmentRecord> {
  return apiRequest(`/api/patients/${encodeURIComponent(input.patientId)}/assessments`, {
    method: 'POST',
    body: JSON.stringify({
      recorded_by: input.recordedBy ?? null,
      age_at_assessment: input.ageAtAssessment,
      height_cm: input.heightCm,
      weight_kg: input.weightKg,
      systolic_bp: input.systolicBp,
      diastolic_bp: input.diastolicBp,
      heart_rate_bpm: input.heartRate,
      spo2_percent: input.spo2,
      respiratory_rate: input.respiratoryRate,
      body_temperature_celsius: input.bodyTemp,
      blood_glucose: input.bloodGlucose,
      glucose_context: input.glucoseContext,
      pain_score: input.painScore,
      pain_region: input.painRegion,
      notes: input.notes.trim(),
      anatomy_config_json: input.anatomyConfigJson ?? null,
    }),
  });
}

export async function deleteAssessmentRecord(assessmentId: string): Promise<{
  deleted: boolean;
  id: string;
  assessment_code: string;
  patient_id: string;
}> {
  return apiRequest(`/api/assessments/${encodeURIComponent(assessmentId)}`, {
    method: 'DELETE',
  });
}

export async function deletePatientRecord(
  patientId: string,
  confirmPatientCode: string
): Promise<{
  deleted: boolean;
  id: string;
  patient_code: string;
  deletedAssessments: number;
}> {
  return apiRequest(`/api/patients/${encodeURIComponent(patientId)}`, {
    method: 'DELETE',
    body: JSON.stringify({ confirmPatientCode }),
  });
}
