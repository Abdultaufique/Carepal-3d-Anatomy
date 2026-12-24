import { createDatabaseConnection, resolveDbPath } from './db';
import { PatientRepository } from '../repositories/patientRepository';

/**
 * Optional development-only seed script.
 * NEVER run automatically in production.
 */
const dbPath = resolveDbPath();
const db = createDatabaseConnection(dbPath);
const repo = new PatientRepository(db);

const p1 = repo.createPatient({
  full_name: 'Dev Sample Patient A',
  age_at_registration: 64,
  anatomical_reference: 'male',
  height_cm: 173,
  weight_kg: 76,
});

repo.createAssessment(p1.id, {
  recorded_by: 'RN-Dev-01',
  age_at_assessment: 64,
  height_cm: 173,
  weight_kg: 76,
  systolic_bp: 130,
  diastolic_bp: 85,
  heart_rate_bpm: 84,
  spo2_percent: 96,
  respiratory_rate: 18,
  body_temperature_celsius: 37.0,
  blood_glucose: 124,
  glucose_context: 'post-meal',
  pain_score: 2,
  pain_region: 'chest',
  notes: 'Development seed assessment 1.',
});

db.close();
console.info(`[CarePal Seed] Development sample patient ${p1.patient_code} seeded into ${dbPath}`);
