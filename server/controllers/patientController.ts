import type { Request, Response } from 'express';
import type { PatientRepository } from '../repositories/patientRepository';
import {
  validateAssessmentPayload,
  validatePatientPayload,
} from '../validators/patientValidator';

export function createPatientController(repo: PatientRepository) {
  return {
    health(_req: Request, res: Response) {
      res.json({ ok: true, database: 'sqlite', timestamp: new Date().toISOString() });
    },

    metrics(_req: Request, res: Response) {
      try {
        res.json(repo.getMetrics());
      } catch {
        res.status(500).json({ error: 'Unable to load dashboard metrics.' });
      }
    },

    listPatients(req: Request, res: Response) {
      try {
        const query = typeof req.query.query === 'string' ? req.query.query : '';
        const includeArchived = req.query.includeArchived === 'true';
        const page = Number(req.query.page) || 1;
        const pageSize = Number(req.query.pageSize) || 10;
        res.json(repo.listPatients({ query, includeArchived, page, pageSize }));
      } catch {
        res.status(500).json({ error: 'Unable to query patient records.' });
      }
    },

    getPatient(req: Request, res: Response) {
      try {
        const result = repo.getPatientById(String(req.params.id));
        if (!result) {
          res.status(404).json({ error: 'Patient record not found.' });
          return;
        }
        res.json(result);
      } catch {
        res.status(500).json({ error: 'Unable to load patient details.' });
      }
    },

    createPatient(req: Request, res: Response) {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const errors = validatePatientPayload(body);
      if (errors.length > 0) {
        res.status(400).json({ error: errors.join(' '), details: errors });
        return;
      }
      try {
        const created = repo.createPatient({
          full_name: String(body.full_name),
          date_of_birth: typeof body.date_of_birth === 'string' ? body.date_of_birth : null,
          age_at_registration:
            typeof body.age_at_registration === 'number' ? body.age_at_registration : null,
          anatomical_reference:
            (body.anatomical_reference as 'male' | 'female' | 'child') ?? 'male',
          height_cm: typeof body.height_cm === 'number' ? body.height_cm : null,
          weight_kg: typeof body.weight_kg === 'number' ? body.weight_kg : null,
          contact_information:
            typeof body.contact_information === 'string' ? body.contact_information : null,
        });
        res.status(201).json(created);
      } catch {
        res.status(500).json({ error: 'Failed to save patient record.' });
      }
    },

    updatePatient(req: Request, res: Response) {
      const body = (req.body ?? {}) as Record<string, unknown>;
      if (body.full_name !== undefined && (typeof body.full_name !== 'string' || !body.full_name.trim())) {
        res.status(400).json({ error: 'full_name cannot be empty.' });
        return;
      }
      try {
        const updated = repo.updatePatient(String(req.params.id), {
          full_name: typeof body.full_name === 'string' ? body.full_name : undefined,
          age_at_registration:
            body.age_at_registration === null || typeof body.age_at_registration === 'number'
              ? (body.age_at_registration as number | null)
              : undefined,
          anatomical_reference:
            body.anatomical_reference === 'male' ||
            body.anatomical_reference === 'female' ||
            body.anatomical_reference === 'child'
              ? body.anatomical_reference
              : undefined,
          height_cm:
            body.height_cm === null || typeof body.height_cm === 'number'
              ? (body.height_cm as number | null)
              : undefined,
          weight_kg:
            body.weight_kg === null || typeof body.weight_kg === 'number'
              ? (body.weight_kg as number | null)
              : undefined,
          contact_information:
            body.contact_information === null || typeof body.contact_information === 'string'
              ? (body.contact_information as string | null)
              : undefined,
          archived_at:
            body.archived_at === null || typeof body.archived_at === 'string'
              ? (body.archived_at as string | null)
              : undefined,
        });
        if (!updated) {
          res.status(404).json({ error: 'Patient record not found.' });
          return;
        }
        res.json(updated);
      } catch {
        res.status(500).json({ error: 'Failed to update patient record.' });
      }
    },

    createAssessment(req: Request, res: Response) {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const errors = validateAssessmentPayload(body);
      if (errors.length > 0) {
        res.status(400).json({ error: errors.join(' '), details: errors });
        return;
      }
      try {
        const created = repo.createAssessment(String(req.params.id), {
          recorded_by: typeof body.recorded_by === 'string' ? body.recorded_by : null,
          age_at_assessment:
            typeof body.age_at_assessment === 'number' ? body.age_at_assessment : null,
          height_cm: Number(body.height_cm),
          weight_kg: Number(body.weight_kg),
          systolic_bp: typeof body.systolic_bp === 'number' ? body.systolic_bp : null,
          diastolic_bp: typeof body.diastolic_bp === 'number' ? body.diastolic_bp : null,
          heart_rate_bpm: typeof body.heart_rate_bpm === 'number' ? body.heart_rate_bpm : null,
          spo2_percent: typeof body.spo2_percent === 'number' ? body.spo2_percent : null,
          respiratory_rate: typeof body.respiratory_rate === 'number' ? body.respiratory_rate : null,
          body_temperature_celsius:
            typeof body.body_temperature_celsius === 'number'
              ? body.body_temperature_celsius
              : null,
          blood_glucose: typeof body.blood_glucose === 'number' ? body.blood_glucose : null,
          glucose_context:
            (body.glucose_context as 'fasting' | 'random' | 'post-meal') ?? 'fasting',
          pain_score: typeof body.pain_score === 'number' ? body.pain_score : null,
          pain_region:
            (body.pain_region as 'none' | 'head' | 'chest' | 'abdomen' | 'pelvis' | 'legs') ??
            'none',
          notes: typeof body.notes === 'string' ? body.notes : '',
        });
        if (!created) {
          res.status(404).json({ error: 'Patient record not found.' });
          return;
        }
        res.status(201).json(created);
      } catch {
        res.status(500).json({ error: 'Failed to save assessment record.' });
      }
    },

    listAssessments(req: Request, res: Response) {
      try {
        res.json(repo.listAssessmentsForPatient(String(req.params.id)));
      } catch {
        res.status(500).json({ error: 'Unable to load assessments.' });
      }
    },

    getAssessment(req: Request, res: Response) {
      try {
        const row = repo.getAssessmentById(String(req.params.id));
        if (!row) {
          res.status(404).json({ error: 'Assessment record not found.' });
          return;
        }
        res.json(row);
      } catch {
        res.status(500).json({ error: 'Unable to load assessment.' });
      }
    },

    deleteAssessment(req: Request, res: Response) {
      const id = String(req.params.id ?? '').trim();
      if (!id) {
        res.status(400).json({ error: 'Assessment ID is required.' });
        return;
      }
      try {
        const result = repo.deleteAssessment(id);
        if (!result) {
          res.status(404).json({ error: 'Assessment record not found.' });
          return;
        }
        res.json(result);
      } catch {
        res.status(500).json({ error: 'Failed to delete assessment record.' });
      }
    },

    deletePatient(req: Request, res: Response) {
      const id = String(req.params.id ?? '').trim();
      if (!id) {
        res.status(400).json({ error: 'Patient ID is required.' });
        return;
      }
      const body = (req.body ?? {}) as { confirmPatientCode?: unknown };
      const confirmCode =
        typeof body.confirmPatientCode === 'string' ? body.confirmPatientCode : undefined;
      try {
        const result = repo.deletePatient(id, confirmCode);
        if (!result) {
          res.status(404).json({ error: 'Patient record not found.' });
          return;
        }
        res.json(result);
      } catch (err) {
        if (err instanceof Error && err.message === 'CONFIRM_CODE_MISMATCH') {
          res.status(400).json({ error: 'Confirmation Patient ID does not match.' });
          return;
        }
        res.status(500).json({ error: 'Failed to delete patient record.' });
      }
    },
  };
}
