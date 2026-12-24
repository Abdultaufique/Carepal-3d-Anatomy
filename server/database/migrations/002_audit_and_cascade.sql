-- CarePal SQLite Schema Migration 002: Audit Logs & ON DELETE CASCADE for patient_assessments

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  action_type TEXT NOT NULL,
  record_type TEXT NOT NULL,
  record_id TEXT NOT NULL,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs (created_at DESC);

-- Rebuild patient_assessments with ON DELETE CASCADE on patient_id
CREATE TABLE patient_assessments_new (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  assessment_code TEXT NOT NULL UNIQUE,
  recorded_at TEXT NOT NULL,
  recorded_by TEXT,
  age_at_assessment INTEGER CHECK (age_at_assessment IS NULL OR (age_at_assessment BETWEEN 0 AND 120)),
  height_cm REAL NOT NULL CHECK (height_cm BETWEEN 45 AND 250),
  weight_kg REAL NOT NULL CHECK (weight_kg BETWEEN 2 AND 300),
  bmi REAL NOT NULL,
  systolic_bp INTEGER CHECK (systolic_bp IS NULL OR (systolic_bp BETWEEN 40 AND 280)),
  diastolic_bp INTEGER CHECK (diastolic_bp IS NULL OR (diastolic_bp BETWEEN 20 AND 180)),
  heart_rate_bpm INTEGER CHECK (heart_rate_bpm IS NULL OR (heart_rate_bpm BETWEEN 25 AND 240)),
  spo2_percent INTEGER CHECK (spo2_percent IS NULL OR (spo2_percent BETWEEN 50 AND 100)),
  respiratory_rate INTEGER CHECK (respiratory_rate IS NULL OR (respiratory_rate BETWEEN 4 AND 60)),
  body_temperature_celsius REAL CHECK (body_temperature_celsius IS NULL OR (body_temperature_celsius BETWEEN 30.0 AND 43.0)),
  blood_glucose REAL CHECK (blood_glucose IS NULL OR (blood_glucose BETWEEN 20 AND 700)),
  glucose_context TEXT NOT NULL DEFAULT 'fasting' CHECK (glucose_context IN ('fasting', 'random', 'post-meal')),
  pain_score INTEGER CHECK (pain_score IS NULL OR (pain_score BETWEEN 0 AND 10)),
  pain_region TEXT NOT NULL DEFAULT 'none' CHECK (pain_region IN ('none', 'head', 'chest', 'abdomen', 'pelvis', 'legs')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  CHECK (systolic_bp IS NULL OR diastolic_bp IS NULL OR systolic_bp > diastolic_bp)
);

INSERT INTO patient_assessments_new SELECT * FROM patient_assessments;
DROP TABLE patient_assessments;
ALTER TABLE patient_assessments_new RENAME TO patient_assessments;
CREATE INDEX IF NOT EXISTS idx_assessments_patient_recorded ON patient_assessments (patient_id, recorded_at DESC);
