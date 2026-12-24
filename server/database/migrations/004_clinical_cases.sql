-- CarePal SQLite Schema Migration 004: Clinical Cases, Documents, Extractions, Observations, Medications, Treatments, Anatomy, Recovery, Templates, Shares & Audit Log

CREATE TABLE IF NOT EXISTS case_templates (
  id TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  config_json TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_by TEXT NOT NULL DEFAULT 'system',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (id, version)
);

CREATE TABLE IF NOT EXISTS clinical_cases (
  id TEXT PRIMARY KEY,
  case_code TEXT NOT NULL UNIQUE,
  patient_id TEXT REFERENCES patients(id) ON DELETE SET NULL,
  patient_alias TEXT NOT NULL DEFAULT '',
  patient_name TEXT NOT NULL DEFAULT '',
  age INTEGER CHECK (age IS NULL OR (age BETWEEN 0 AND 120)),
  sex TEXT CHECK (sex IS NULL OR sex IN ('male', 'female', 'child')),
  case_title TEXT NOT NULL CHECK (length(trim(case_title)) >= 1),
  case_category TEXT NOT NULL,
  affected_body_part TEXT NOT NULL DEFAULT '',
  case_status TEXT NOT NULL DEFAULT 'Draft' CHECK (
    case_status IN (
      'Draft',
      'Documents Uploaded',
      'Awaiting Verification',
      'Verified',
      'Active Treatment',
      'Recovery Monitoring',
      'Completed',
      'Archived'
    )
  ),
  template_id TEXT NOT NULL,
  template_version INTEGER NOT NULL DEFAULT 1,
  assigned_professionals_json TEXT NOT NULL DEFAULT '[]',
  mode TEXT NOT NULL DEFAULT 'educational_demo' CHECK (mode IN ('educational_demo', 'authorized_patient')),
  template_values_json TEXT NOT NULL DEFAULT '{}',
  planned_recovery_days INTEGER CHECK (planned_recovery_days IS NULL OR planned_recovery_days >= 0),
  treatment_start_date TEXT,
  recovery_source TEXT NOT NULL DEFAULT '',
  owner_user_id TEXT NOT NULL DEFAULT 'demo-clinician',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_clinical_cases_patient ON clinical_cases (patient_id);
CREATE INDEX IF NOT EXISTS idx_clinical_cases_status ON clinical_cases (case_status);
CREATE INDEX IF NOT EXISTS idx_clinical_cases_updated ON clinical_cases (updated_at DESC);

CREATE TABLE IF NOT EXISTS clinical_documents (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES clinical_cases(id) ON DELETE CASCADE,
  original_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_reference TEXT NOT NULL,
  file_size_bytes INTEGER NOT NULL CHECK (file_size_bytes > 0),
  page_count INTEGER NOT NULL DEFAULT 1,
  document_type TEXT NOT NULL DEFAULT 'Unknown / Needs Manual Classification',
  document_date TEXT,
  upload_status TEXT NOT NULL DEFAULT 'uploaded',
  processing_status TEXT NOT NULL DEFAULT 'pending',
  uploaded_by TEXT NOT NULL DEFAULT 'demo-clinician',
  associated_patient_id TEXT,
  checksum_sha256 TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_clinical_docs_case ON clinical_documents (case_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_clinical_docs_case_checksum ON clinical_documents (case_id, checksum_sha256);

CREATE TABLE IF NOT EXISTS document_extractions (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES clinical_documents(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  schema_version TEXT NOT NULL,
  extraction_json TEXT NOT NULL,
  extraction_status TEXT NOT NULL DEFAULT 'completed',
  review_status TEXT NOT NULL DEFAULT 'pending_review' CHECK (
    review_status IN ('pending_review', 'partially_verified', 'verified', 'rejected')
  ),
  reviewed_by TEXT,
  reviewed_at TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_doc_extractions_doc ON document_extractions (document_id, created_at DESC);

CREATE TABLE IF NOT EXISTS clinical_observations (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES clinical_cases(id) ON DELETE CASCADE,
  observation_category TEXT NOT NULL CHECK (observation_category IN ('vital', 'nursing')),
  observation_type TEXT NOT NULL,
  raw_value TEXT NOT NULL,
  normalized_value TEXT NOT NULL DEFAULT '',
  unit TEXT NOT NULL DEFAULT '',
  original_written_value TEXT NOT NULL DEFAULT '',
  observed_date TEXT NOT NULL DEFAULT '',
  observed_time TEXT NOT NULL DEFAULT '',
  observed_at TEXT NOT NULL,
  source_document_id TEXT REFERENCES clinical_documents(id) ON DELETE SET NULL,
  source_page INTEGER NOT NULL DEFAULT 1,
  source_snippet TEXT NOT NULL DEFAULT '',
  confidence TEXT NOT NULL DEFAULT 'medium' CHECK (confidence IN ('high', 'medium', 'low', 'unreadable', 'missing')),
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'corrected', 'rejected', 'uncertain')),
  provenance TEXT NOT NULL DEFAULT 'ai_extracted' CHECK (provenance IN ('ai_extracted', 'human_corrected', 'human_verified', 'manual')),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_clinical_obs_case_time ON clinical_observations (case_id, observed_at ASC);

CREATE TABLE IF NOT EXISTS medication_orders (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES clinical_cases(id) ON DELETE CASCADE,
  medication_name TEXT NOT NULL,
  brand TEXT NOT NULL DEFAULT '',
  strength TEXT NOT NULL DEFAULT '',
  dose TEXT NOT NULL DEFAULT '',
  unit TEXT NOT NULL DEFAULT '',
  route TEXT NOT NULL DEFAULT '',
  frequency TEXT NOT NULL DEFAULT '',
  prescribed_start_date TEXT NOT NULL DEFAULT '',
  prescribed_end_date TEXT NOT NULL DEFAULT '',
  prescriber TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Prescribed',
  source_document_id TEXT REFERENCES clinical_documents(id) ON DELETE SET NULL,
  source_page INTEGER NOT NULL DEFAULT 1,
  confidence TEXT NOT NULL DEFAULT 'medium',
  verification_status TEXT NOT NULL DEFAULT 'pending',
  provenance TEXT NOT NULL DEFAULT 'ai_extracted',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS medication_administrations (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES clinical_cases(id) ON DELETE CASCADE,
  order_id TEXT REFERENCES medication_orders(id) ON DELETE SET NULL,
  medication_name TEXT NOT NULL,
  dose TEXT NOT NULL DEFAULT '',
  unit TEXT NOT NULL DEFAULT '',
  route TEXT NOT NULL DEFAULT '',
  administered_at TEXT NOT NULL,
  administration_status TEXT NOT NULL DEFAULT 'Administered' CHECK (
    administration_status IN ('Prescribed', 'Administered', 'Missed', 'Held', 'Discontinued', 'Refused', 'Unclear', 'Not documented')
  ),
  operator_id TEXT NOT NULL DEFAULT '',
  source_document_id TEXT REFERENCES clinical_documents(id) ON DELETE SET NULL,
  source_page INTEGER NOT NULL DEFAULT 1,
  confidence TEXT NOT NULL DEFAULT 'medium',
  verification_status TEXT NOT NULL DEFAULT 'pending',
  provenance TEXT NOT NULL DEFAULT 'ai_extracted',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS treatment_events (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES clinical_cases(id) ON DELETE CASCADE,
  intervention TEXT NOT NULL,
  procedure_name TEXT NOT NULL DEFAULT '',
  treatment_date TEXT NOT NULL,
  body_region TEXT NOT NULL DEFAULT '',
  laterality TEXT NOT NULL DEFAULT '',
  anatomical_structure_id TEXT NOT NULL DEFAULT '',
  device_used TEXT NOT NULL DEFAULT '',
  cast_details TEXT NOT NULL DEFAULT '',
  surgical_details TEXT NOT NULL DEFAULT '',
  follow_up_instructions TEXT NOT NULL DEFAULT '',
  documented_duration_days INTEGER,
  stage TEXT NOT NULL DEFAULT 'during' CHECK (stage IN ('before', 'during', 'follow_up', 'recovery')),
  source_document_id TEXT REFERENCES clinical_documents(id) ON DELETE SET NULL,
  source_page INTEGER NOT NULL DEFAULT 1,
  verification_status TEXT NOT NULL DEFAULT 'pending',
  provenance TEXT NOT NULL DEFAULT 'ai_extracted',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS anatomy_findings (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES clinical_cases(id) ON DELETE CASCADE,
  anatomical_structure_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  anatomical_system TEXT NOT NULL,
  laterality TEXT NOT NULL DEFAULT 'unspecified',
  body_region TEXT NOT NULL DEFAULT 'full',
  finding_summary TEXT NOT NULL DEFAULT '',
  clinical_status TEXT NOT NULL DEFAULT 'Documented',
  available_3d_asset INTEGER NOT NULL DEFAULT 0,
  asset_mesh_names_json TEXT NOT NULL DEFAULT '[]',
  source_finding_id TEXT NOT NULL DEFAULT '',
  source_document_id TEXT REFERENCES clinical_documents(id) ON DELETE SET NULL,
  verification_status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS recovery_observations (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES clinical_cases(id) ON DELETE CASCADE,
  metric TEXT NOT NULL,
  value TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT '',
  observation_kind TEXT NOT NULL DEFAULT 'observed_improvement' CHECK (
    observation_kind IN ('observed_improvement', 'clinician_assessed', 'educational_simulated')
  ),
  observed_at TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  source_document_id TEXT REFERENCES clinical_documents(id) ON DELETE SET NULL,
  verification_status TEXT NOT NULL DEFAULT 'verified',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS case_shares (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES clinical_cases(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  user_label TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL CHECK (
    role IN ('Patient', 'Treating Clinician', 'Nurse', 'Physiotherapist', 'Clinical Record Reviewer', 'Administrator')
  ),
  permissions_json TEXT NOT NULL,
  consent_documented INTEGER NOT NULL DEFAULT 0,
  granted_by TEXT NOT NULL,
  granted_at TEXT NOT NULL,
  revoked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_case_shares_case_user ON case_shares (case_id, user_id);

CREATE TABLE IF NOT EXISTS case_audit_log (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES clinical_cases(id) ON DELETE CASCADE,
  actor_id TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL DEFAULT '',
  target_id TEXT NOT NULL DEFAULT '',
  details_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_case_audit_case_time ON case_audit_log (case_id, created_at DESC);
