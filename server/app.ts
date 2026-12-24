import type Database from 'better-sqlite3';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ClinicalCasesRepository } from './repositories/clinicalCasesRepository';
import { PatientRepository } from './repositories/patientRepository';
import { createClinicalCasesRoutes } from './routes/clinicalCasesRoutes';
import { createPatientRoutes } from './routes/patientRoutes';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');

export function createApp(db: Database.Database) {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  const repo = new PatientRepository(db);
  const clinicalCasesRepo = new ClinicalCasesRepository(db);
  app.use('/api', createPatientRoutes(repo));
  app.use('/api', createClinicalCasesRoutes(clinicalCasesRepo));

  if (fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  return app;
}
