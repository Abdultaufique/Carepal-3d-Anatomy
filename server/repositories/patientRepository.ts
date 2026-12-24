import type Database from 'better-sqlite3';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { CreateAssessmentInput, CreatePatientInput } from '../validators/patientValidator';

export interface PatientRow {
  id: string;
  patient_code: string;
  full_name: string;
  date_of_birth: string | null;
  age_at_registration: number | null;
  anatomical_reference: 'male' | 'female' | 'child';
  height_cm: number | null;
  weight_kg: number | null;
  contact_information: string | null;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
}

export interface AssessmentRow {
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
  glucose_context: 'fasting' | 'random' | 'post-meal';
  pain_score: number | null;
  pain_region: 'none' | 'head' | 'chest' | 'abdomen' | 'pelvis' | 'legs';
  notes: string;
  anatomy_config_json?: string | null;
  created_at: string;
}

export interface PatientListItem extends PatientRow {
  assessment_count: number;
  latest_assessment: AssessmentRow | null;
}

const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function generateReadableCode(prefix: string): string {
  const bytes = crypto.randomBytes(6);
  let code = `${prefix}-`;
  for (let i = 0; i < 6; i += 1) {
    code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return code;
}

function computeBmi(heightCm: number, weightKg: number): number {
  const hM = heightCm / 100;
  return Number((weightKg / (hM * hM)).toFixed(1));
}

export class PatientRepository {
  private db: Database.Database;

  constructor(db: Database.Database) {
    this.db = db;
  }

  private nextUniqueCode(table: 'patients' | 'patient_assessments', column: 'patient_code' | 'assessment_code', prefix: string): string {
    const check = this.db.prepare(`SELECT 1 FROM ${table} WHERE ${column} = ?`);
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const candidate = generateReadableCode(prefix);
      if (!check.get(candidate)) return candidate;
    }
    return `${prefix}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  }

  getMetrics() {
    const totalPatients = (
      this.db.prepare('SELECT COUNT(*) AS cnt FROM patients WHERE archived_at IS NULL').get() as { cnt: number }
    ).cnt;
    const totalAssessments = (
      this.db.prepare('SELECT COUNT(*) AS cnt FROM patient_assessments').get() as { cnt: number }
    ).cnt;
    const recentPatients = this.db
      .prepare('SELECT * FROM patients WHERE archived_at IS NULL ORDER BY created_at DESC LIMIT 5')
      .all() as PatientRow[];
    const recentAssessments = this.db
      .prepare('SELECT * FROM patient_assessments ORDER BY recorded_at DESC LIMIT 5')
      .all() as AssessmentRow[];
    return { totalPatients, totalAssessments, recentPatients, recentAssessments };
  }

  listPatients(params: {
    query?: string;
    includeArchived?: boolean;
    page?: number;
    pageSize?: number;
  }): { rows: PatientListItem[]; totalCount: number } {
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.max(1, Math.min(50, params.pageSize ?? 10));
    const offset = (page - 1) * pageSize;

    const where: string[] = [];
    const args: unknown[] = [];

    if (!params.includeArchived) {
      where.push('p.archived_at IS NULL');
    }
    const q = (params.query ?? '').trim();
    if (q) {
      where.push('(p.patient_code LIKE ? OR p.full_name LIKE ?)');
      const pattern = `%${q}%`;
      args.push(pattern, pattern);
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
    const totalRow = this.db
      .prepare(`SELECT COUNT(*) AS cnt FROM patients p ${whereSql}`)
      .get(...args) as { cnt: number };

    const patients = this.db
      .prepare(
        `SELECT p.*,
          (SELECT COUNT(*) FROM patient_assessments a WHERE a.patient_id = p.id) AS assessment_count
         FROM patients p
         ${whereSql}
         ORDER BY p.updated_at DESC
         LIMIT ? OFFSET ?`
      )
      .all(...args, pageSize, offset) as (PatientRow & { assessment_count: number })[];

    const latestStmt = this.db.prepare(
      'SELECT * FROM patient_assessments WHERE patient_id = ? ORDER BY recorded_at DESC LIMIT 1'
    );

    const rows: PatientListItem[] = patients.map((p) => ({
      ...p,
      latest_assessment: (latestStmt.get(p.id) as AssessmentRow | undefined) ?? null,
    }));

    return { rows, totalCount: totalRow.cnt };
  }

  getPatientById(id: string): { patient: PatientRow; assessments: AssessmentRow[] } | null {
    const patient = this.db.prepare('SELECT * FROM patients WHERE id = ?').get(id) as
      | PatientRow
      | undefined;
    if (!patient) return null;
    const assessments = this.db
      .prepare('SELECT * FROM patient_assessments WHERE patient_id = ? ORDER BY recorded_at DESC')
      .all(id) as AssessmentRow[];
    return { patient, assessments };
  }

  createPatient(input: CreatePatientInput): PatientRow {
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const patientCode = this.nextUniqueCode('patients', 'patient_code', 'CP');

    this.db
      .prepare(
        `INSERT INTO patients (
          id, patient_code, full_name, date_of_birth, age_at_registration,
          anatomical_reference, height_cm, weight_kg, contact_information,
          created_at, updated_at, archived_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`
      )
      .run(
        id,
        patientCode,
        input.full_name.trim(),
        input.date_of_birth ?? null,
        input.age_at_registration ?? null,
        input.anatomical_reference ?? 'male',
        input.height_cm ?? null,
        input.weight_kg ?? null,
        input.contact_information?.trim() || null,
        now,
        now
      );

    return this.db.prepare('SELECT * FROM patients WHERE id = ?').get(id) as PatientRow;
  }

  updatePatient(
    id: string,
    patch: Partial<{
      full_name: string;
      date_of_birth: string | null;
      age_at_registration: number | null;
      anatomical_reference: 'male' | 'female' | 'child';
      height_cm: number | null;
      weight_kg: number | null;
      contact_information: string | null;
      archived_at: string | null;
    }>
  ): PatientRow | null {
    const existing = this.db.prepare('SELECT * FROM patients WHERE id = ?').get(id) as
      | PatientRow
      | undefined;
    if (!existing) return null;

    const now = new Date().toISOString();
    const next = {
      full_name: patch.full_name !== undefined ? patch.full_name.trim() : existing.full_name,
      date_of_birth: patch.date_of_birth !== undefined ? patch.date_of_birth : existing.date_of_birth,
      age_at_registration:
        patch.age_at_registration !== undefined
          ? patch.age_at_registration
          : existing.age_at_registration,
      anatomical_reference: patch.anatomical_reference ?? existing.anatomical_reference,
      height_cm: patch.height_cm !== undefined ? patch.height_cm : existing.height_cm,
      weight_kg: patch.weight_kg !== undefined ? patch.weight_kg : existing.weight_kg,
      contact_information:
        patch.contact_information !== undefined
          ? patch.contact_information
          : existing.contact_information,
      archived_at: patch.archived_at !== undefined ? patch.archived_at : existing.archived_at,
    };

    this.db
      .prepare(
        `UPDATE patients
         SET full_name = ?, date_of_birth = ?, age_at_registration = ?,
             anatomical_reference = ?, height_cm = ?, weight_kg = ?,
             contact_information = ?, archived_at = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        next.full_name,
        next.date_of_birth,
        next.age_at_registration,
        next.anatomical_reference,
        next.height_cm,
        next.weight_kg,
        next.contact_information,
        next.archived_at,
        now,
        id
      );

    return this.db.prepare('SELECT * FROM patients WHERE id = ?').get(id) as PatientRow;
  }

  createAssessment(patientId: string, input: CreateAssessmentInput): AssessmentRow | null {
    const patient = this.db.prepare('SELECT * FROM patients WHERE id = ?').get(patientId) as
      | PatientRow
      | undefined;
    if (!patient) return null;

    const id = crypto.randomUUID();
    const assessmentCode = this.nextUniqueCode('patient_assessments', 'assessment_code', 'AS');
    const now = new Date().toISOString();
    const bmi = computeBmi(input.height_cm, input.weight_kg);

    const tx = this.db.transaction(() => {
      this.db
        .prepare(
          `INSERT INTO patient_assessments (
            id, patient_id, assessment_code, recorded_at, recorded_by,
            age_at_assessment, height_cm, weight_kg, bmi,
            systolic_bp, diastolic_bp, heart_rate_bpm, spo2_percent,
            respiratory_rate, body_temperature_celsius, blood_glucose,
            glucose_context, pain_score, pain_region, notes, anatomy_config_json, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          id,
          patientId,
          assessmentCode,
          now,
          input.recorded_by?.trim() || null,
          input.age_at_assessment ?? patient.age_at_registration ?? null,
          input.height_cm,
          input.weight_kg,
          bmi,
          input.systolic_bp ?? null,
          input.diastolic_bp ?? null,
          input.heart_rate_bpm ?? null,
          input.spo2_percent ?? null,
          input.respiratory_rate ?? null,
          input.body_temperature_celsius ?? null,
          input.blood_glucose ?? null,
          input.glucose_context ?? 'fasting',
          input.pain_score ?? null,
          input.pain_region ?? 'none',
          (input.notes ?? '').trim(),
          input.anatomy_config_json ?? null,
          now
        );

      this.db
        .prepare('UPDATE patients SET height_cm = ?, weight_kg = ?, updated_at = ? WHERE id = ?')
        .run(input.height_cm, input.weight_kg, now, patientId);
    });

    tx();
    return this.db.prepare('SELECT * FROM patient_assessments WHERE id = ?').get(id) as AssessmentRow;
  }

  listAssessmentsForPatient(patientId: string): AssessmentRow[] {
    return this.db
      .prepare('SELECT * FROM patient_assessments WHERE patient_id = ? ORDER BY recorded_at DESC')
      .all(patientId) as AssessmentRow[];
  }

  getAssessmentById(id: string): AssessmentRow | null {
    return (
      (this.db.prepare('SELECT * FROM patient_assessments WHERE id = ?').get(id) as
        | AssessmentRow
        | undefined) ?? null
    );
  }

  private writeAudit(
    actionType: string,
    recordType: 'patient' | 'patient_assessment',
    recordId: string,
    metadata: Record<string, unknown> = {}
  ) {
    this.db
      .prepare(
        'INSERT INTO audit_logs (id, action_type, record_type, record_id, metadata_json, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(
        crypto.randomUUID(),
        actionType,
        recordType,
        recordId,
        JSON.stringify(metadata),
        new Date().toISOString()
      );
  }

  private createBackupBeforeDelete(): void {
    const dbFile = this.db.name;
    if (!dbFile || dbFile === ':memory:' || !fs.existsSync(dbFile)) return;
    try {
      const backupDir = path.join(path.dirname(dbFile), 'backups');
      fs.mkdirSync(backupDir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      fs.copyFileSync(dbFile, path.join(backupDir, `carepal_pre_delete_${stamp}.sqlite`));
    } catch {
      // Non-fatal if filesystem backup cannot be written
    }
  }

  deleteAssessment(assessmentId: string): { deleted: boolean; id: string; assessment_code: string; patient_id: string } | null {
    const existing = this.getAssessmentById(assessmentId);
    if (!existing) return null;

    const tx = this.db.transaction(() => {
      const info = this.db
        .prepare('DELETE FROM patient_assessments WHERE id = ?')
        .run(assessmentId);
      if (info.changes === 0) {
        throw new Error('Assessment delete affected 0 rows');
      }
      this.writeAudit('delete_assessment', 'patient_assessment', assessmentId, {
        assessment_code: existing.assessment_code,
        patient_id: existing.patient_id,
      });
    });

    tx();
    return {
      deleted: true,
      id: existing.id,
      assessment_code: existing.assessment_code,
      patient_id: existing.patient_id,
    };
  }

  deletePatient(
    patientId: string,
    confirmPatientCode?: string
  ): { deleted: boolean; id: string; patient_code: string; deletedAssessments: number } | null {
    const existing = this.db.prepare('SELECT * FROM patients WHERE id = ?').get(patientId) as
      | PatientRow
      | undefined;
    if (!existing) return null;

    if (confirmPatientCode !== undefined && confirmPatientCode.trim() !== existing.patient_code) {
      throw new Error('CONFIRM_CODE_MISMATCH');
    }

    this.createBackupBeforeDelete();

    let deletedAssessments = 0;
    const tx = this.db.transaction(() => {
      const assessInfo = this.db
        .prepare('DELETE FROM patient_assessments WHERE patient_id = ?')
        .run(patientId);
      deletedAssessments = assessInfo.changes;

      const patInfo = this.db.prepare('DELETE FROM patients WHERE id = ?').run(patientId);
      if (patInfo.changes === 0) {
        throw new Error('Patient delete affected 0 rows');
      }

      this.writeAudit('delete_patient', 'patient', patientId, {
        patient_code: existing.patient_code,
        deleted_assessments: deletedAssessments,
      });
    });

    tx();
    return {
      deleted: true,
      id: existing.id,
      patient_code: existing.patient_code,
      deletedAssessments,
    };
  }
}
