-- CarePal SQLite Schema Migration 001: Patients & Patient Assessments

CREATE TABLE IF NOT EXISTS patients (
  id TEXT PRIMARY KEY,
  patient_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL CHECK (length(trim(full_name)) >= 1),
  date_of_birth TEXT,
  age_at_registration INTEGER CHECK (age_at_registration IS NULL OR (age_at_registration BETWEEN 0 AND 120)),
  anatomical_reference TEXT NOT NULL DEFAULT 'male' CHECK (anatomical_reference IN ('male', 'female', 'child')),
  height_cm REAL CHECK (height_cm IS NULL OR (height_cm BETWEEN 45 AND 250)),
  weight_kg REAL CHECK (weight_kg IS NULL OR (weight_kg BETWEEN 2 AND 300)),
  contact_information TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  archived_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_patients_code ON patients (patient_code);
CREATE INDEX IF NOT EXISTS idx_patients_name ON patients (full_name);
CREATE INDEX IF NOT EXISTS idx_patients_archived ON patients (archived_at);

CREATE TABLE IF NOT EXISTS patient_assessments (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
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

CREATE INDEX IF NOT EXISTS idx_assessments_patient_recorded ON patient_assessments (patient_id, recorded_at DESC);
