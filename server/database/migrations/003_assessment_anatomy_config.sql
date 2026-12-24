-- Add versioned patient anatomy configuration JSON column to patient_assessments
ALTER TABLE patient_assessments ADD COLUMN anatomy_config_json TEXT;
