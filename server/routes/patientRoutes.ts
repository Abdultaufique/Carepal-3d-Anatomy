import { Router } from 'express';
import type { PatientRepository } from '../repositories/patientRepository';
import { createPatientController } from '../controllers/patientController';

export function createPatientRoutes(repo: PatientRepository): Router {
  const router = Router();
  const ctrl = createPatientController(repo);

  router.get('/health', ctrl.health);
  router.get('/metrics', ctrl.metrics);
  router.get('/patients', ctrl.listPatients);
  router.post('/patients', ctrl.createPatient);
  router.get('/patients/:id', ctrl.getPatient);
  router.patch('/patients/:id', ctrl.updatePatient);
  router.delete('/patients/:id', ctrl.deletePatient);
  router.get('/patients/:id/assessments', ctrl.listAssessments);
  router.post('/patients/:id/assessments', ctrl.createAssessment);
  router.get('/assessments/:id', ctrl.getAssessment);
  router.delete('/assessments/:id', ctrl.deleteAssessment);

  return router;
}
