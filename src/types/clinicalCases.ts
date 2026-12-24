export const CLINICAL_EXTRACTION_SCHEMA_VERSION = 'clinical-extraction-v1';

export const DOCUMENT_CLASSIFICATIONS = [
  'Medical Prescription',
  'Nursing Progress Notes',
  'Vital Monitoring Sheet',
  'Medication Administration Record',
  'Discharge Summary',
  'Laboratory Report',
  'X-ray Report',
  'CT Scan Report',
  'MRI Report',
  'Dental Record',
  'Orthopedic Record',
  'Physiotherapy Record',
  'Surgical Record',
  'General Medical Report',
  'Unknown / Needs Manual Classification',
] as const;

export type DocumentClassification = (typeof DOCUMENT_CLASSIFICATIONS)[number];

export const CASE_STATUSES = [
  'Draft',
  'Documents Uploaded',
  'Awaiting Verification',
  'Verified',
  'Active Treatment',
  'Recovery Monitoring',
  'Completed',
  'Archived',
] as const;

export type ClinicalCaseStatus = (typeof CASE_STATUSES)[number];

export type ExtractionConfidence = 'high' | 'medium' | 'low' | 'unreadable' | 'missing';
export type FieldVerificationStatus = 'pending' | 'verified' | 'corrected' | 'rejected' | 'uncertain';
export type FieldProvenance = 'ai_extracted' | 'human_corrected' | 'human_verified' | 'manual';

export const MEDICATION_ADMIN_STATUSES = [
  'Prescribed',
  'Administered',
  'Missed',
  'Held',
  'Discontinued',
  'Refused',
  'Unclear',
  'Not documented',
] as const;

export type MedicationAdminStatus = (typeof MEDICATION_ADMIN_STATUSES)[number];

export const CLINICAL_ROLES = [
  'Patient',
  'Treating Clinician',
  'Nurse',
  'Physiotherapist',
  'Clinical Record Reviewer',
  'Administrator',
] as const;

export type ClinicalRole = (typeof CLINICAL_ROLES)[number];

export type ClinicalPermission =
  | 'view_case'
  | 'upload_documents'
  | 'extract_information'
  | 'review_extraction'
  | 'correct_information'
  | 'verify_information'
  | 'add_observations'
  | 'add_treatments'
  | 'add_recovery'
  | 'export_records'
  | 'manage_access'
  | 'manage_templates';

export interface ExtractionFieldMeta {
  sourceFilename: string;
  sourcePage: number;
  sourceSnippet: string;
  approximateLocation?: string;
  confidence: ExtractionConfidence;
  verificationStatus: FieldVerificationStatus;
  provenance: FieldProvenance;
}

export interface ExtractedVitalObservation {
  id: string;
  observationType: string;
  rawValue: string;
  normalizedValue: string;
  unit: string;
  originalWrittenValue: string;
  observedDate: string;
  observedTime: string;
  sourcePage: number;
  sourceSnippet: string;
  confidence: ExtractionConfidence;
  verificationStatus: FieldVerificationStatus;
}

export interface ExtractedNursingObservation {
  id: string;
  observationType: string;
  summary: string;
  observedDate: string;
  observedTime: string;
  sourcePage: number;
  sourceSnippet: string;
  confidence: ExtractionConfidence;
  verificationStatus: FieldVerificationStatus;
}

export interface ExtractedMedicationOrder {
  id: string;
  medicationName: string;
  brand: string;
  strength: string;
  dose: string;
  unit: string;
  route: string;
  frequency: string;
  prescribedStartDate: string;
  prescribedEndDate: string;
  prescriber: string;
  sourcePage: number;
  sourceSnippet: string;
  confidence: ExtractionConfidence;
  verificationStatus: FieldVerificationStatus;
}

export interface ExtractedMedicationAdministration {
  id: string;
  medicationName: string;
  dose: string;
  unit: string;
  route: string;
  administeredDate: string;
  administeredTime: string;
  administrationStatus: MedicationAdminStatus;
  operatorId: string;
  sourcePage: number;
  sourceSnippet: string;
  confidence: ExtractionConfidence;
  verificationStatus: FieldVerificationStatus;
}

export interface ExtractedTreatmentProcedure {
  id: string;
  intervention: string;
  procedureName: string;
  treatmentDate: string;
  bodyRegion: string;
  laterality: string;
  anatomicalStructure: string;
  deviceUsed: string;
  castDetails: string;
  surgicalDetails: string;
  followUpInstructions: string;
  documentedDurationDays: number | null;
  sourcePage: number;
  sourceSnippet: string;
  confidence: ExtractionConfidence;
  verificationStatus: FieldVerificationStatus;
}

export interface ExtractedIntakeOutput {
  id: string;
  kind: 'oral_intake' | 'iv_fluid' | 'urine_output' | 'other_output';
  value: string;
  unit: string;
  interval: string;
  observedDate: string;
  observedTime: string;
  sourcePage: number;
  sourceSnippet: string;
  confidence: ExtractionConfidence;
  verificationStatus: FieldVerificationStatus;
}

export interface ExtractedRecoveryObservation {
  id: string;
  metric: string;
  observation: string;
  observedDate: string;
  sourcePage: number;
  sourceSnippet: string;
  confidence: ExtractionConfidence;
  verificationStatus: FieldVerificationStatus;
}

export interface StructuredClinicalExtraction {
  schemaVersion: string;
  documentClassification: DocumentClassification;
  classificationUncertain: boolean;
  documentDate: string;
  pageCount: number;
  patientInfo: {
    patientId: string;
    name: string;
    age: number | null;
    sex: 'male' | 'female' | 'child' | null;
    admissionDate: string;
    encounterDate: string;
    department: string;
  };
  clinicalHistory: {
    recordedDiagnosis: string;
    symptoms: string[];
    chiefComplaints: string[];
    medicalHistory: string[];
    surgicalHistory: string[];
    existingConditions: string[];
    allergies: string[];
  };
  vitalObservations: ExtractedVitalObservation[];
  nursingObservations: ExtractedNursingObservation[];
  medicationOrders: ExtractedMedicationOrder[];
  medicationAdministrations: ExtractedMedicationAdministration[];
  treatmentsAndProcedures: ExtractedTreatmentProcedure[];
  intakeAndOutput: ExtractedIntakeOutput[];
  recoveryObservations: ExtractedRecoveryObservation[];
  anatomicalTargets: Array<{
    structureName: string;
    system: string;
    laterality: string;
    region: string;
    finding: string;
    sourcePage: number;
  }>;
  extractionNotes: string[];
}

export interface TemplateFieldConfig {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'textarea';
  required: boolean;
  options?: string[];
  placeholder?: string;
}

export interface ClinicalCaseTemplate {
  id: string;
  version: number;
  category: string;
  title: string;
  description: string;
  applicableSystems: string[];
  relevantDocuments: DocumentClassification[];
  recoveryMeasures: string[];
  followUpFields: string[];
  fields: TemplateFieldConfig[];
  isActive: boolean;
}

export interface ClinicalCaseRecord {
  id: string;
  case_code: string;
  patient_id: string | null;
  patient_alias: string;
  patient_name: string;
  age: number | null;
  sex: 'male' | 'female' | 'child' | null;
  case_title: string;
  case_category: string;
  affected_body_part: string;
  case_status: ClinicalCaseStatus;
  template_id: string;
  template_version: number;
  assigned_professionals: string[];
  mode: 'educational_demo' | 'authorized_patient';
  template_values: Record<string, string | number>;
  planned_recovery_days: number | null;
  treatment_start_date: string | null;
  recovery_source: string;
  owner_user_id: string;
  created_at: string;
  updated_at: string;
}

export interface ClinicalDocumentRecord {
  id: string;
  case_id: string;
  original_filename: string;
  mime_type: string;
  file_size_bytes: number;
  page_count: number;
  document_type: DocumentClassification;
  document_date: string | null;
  upload_status: string;
  processing_status: string;
  uploaded_by: string;
  associated_patient_id: string | null;
  checksum_sha256: string;
  created_at: string;
}

export interface DocumentExtractionRecord {
  id: string;
  document_id: string;
  provider: string;
  model: string;
  schema_version: string;
  extraction: StructuredClinicalExtraction;
  extraction_status: string;
  review_status: 'pending_review' | 'partially_verified' | 'verified' | 'rejected';
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface ClinicalObservationRecord {
  id: string;
  case_id: string;
  observation_category: 'vital' | 'nursing';
  observation_type: string;
  raw_value: string;
  normalized_value: string;
  unit: string;
  original_written_value: string;
  observed_date: string;
  observed_time: string;
  observed_at: string;
  source_document_id: string | null;
  source_page: number;
  source_snippet: string;
  confidence: ExtractionConfidence;
  verification_status: FieldVerificationStatus;
  provenance: FieldProvenance;
  created_at: string;
}

export interface MedicationOrderRecord {
  id: string;
  case_id: string;
  medication_name: string;
  brand: string;
  strength: string;
  dose: string;
  unit: string;
  route: string;
  frequency: string;
  prescribed_start_date: string;
  prescribed_end_date: string;
  prescriber: string;
  status: string;
  source_document_id: string | null;
  source_page: number;
  confidence: ExtractionConfidence;
  verification_status: FieldVerificationStatus;
  provenance: FieldProvenance;
  created_at: string;
}

export interface MedicationAdministrationRecord {
  id: string;
  case_id: string;
  order_id: string | null;
  medication_name: string;
  dose: string;
  unit: string;
  route: string;
  administered_at: string;
  administration_status: MedicationAdminStatus;
  operator_id: string;
  source_document_id: string | null;
  source_page: number;
  confidence: ExtractionConfidence;
  verification_status: FieldVerificationStatus;
  provenance: FieldProvenance;
  created_at: string;
}

export interface TreatmentEventRecord {
  id: string;
  case_id: string;
  intervention: string;
  procedure_name: string;
  treatment_date: string;
  body_region: string;
  laterality: string;
  anatomical_structure_id: string;
  device_used: string;
  cast_details: string;
  surgical_details: string;
  follow_up_instructions: string;
  documented_duration_days: number | null;
  stage: 'before' | 'during' | 'follow_up' | 'recovery';
  source_document_id: string | null;
  source_page: number;
  verification_status: FieldVerificationStatus;
  provenance: FieldProvenance;
  created_at: string;
}

export interface AnatomyFindingRecord {
  id: string;
  case_id: string;
  anatomical_structure_id: string;
  display_name: string;
  anatomical_system: string;
  laterality: string;
  body_region: string;
  finding_summary: string;
  clinical_status: string;
  available_3d_asset: boolean;
  asset_mesh_names: string[];
  source_finding_id: string;
  source_document_id: string | null;
  verification_status: FieldVerificationStatus;
  created_at: string;
}

export interface RecoveryObservationRecord {
  id: string;
  case_id: string;
  metric: string;
  value: string;
  unit: string;
  observation_kind: 'observed_improvement' | 'clinician_assessed' | 'educational_simulated';
  observed_at: string;
  notes: string;
  source_document_id: string | null;
  verification_status: FieldVerificationStatus;
  created_at: string;
}

export interface CaseShareRecord {
  id: string;
  case_id: string;
  user_id: string;
  user_label: string;
  role: ClinicalRole;
  permissions: ClinicalPermission[];
  consent_documented: boolean;
  granted_by: string;
  granted_at: string;
  revoked_at: string | null;
}

export interface CaseAuditRecord {
  id: string;
  case_id: string;
  actor_id: string;
  actor_role: string;
  action: string;
  target_type: string;
  target_id: string;
  details: Record<string, unknown>;
  created_at: string;
}

export interface ClinicalCaseDetailBundle {
  caseRecord: ClinicalCaseRecord;
  template: ClinicalCaseTemplate | null;
  documents: ClinicalDocumentRecord[];
  extractions: DocumentExtractionRecord[];
  observations: ClinicalObservationRecord[];
  medicationOrders: MedicationOrderRecord[];
  medicationAdministrations: MedicationAdministrationRecord[];
  treatmentEvents: TreatmentEventRecord[];
  anatomyFindings: AnatomyFindingRecord[];
  recoveryObservations: RecoveryObservationRecord[];
  shares: CaseShareRecord[];
  auditLog: CaseAuditRecord[];
}
