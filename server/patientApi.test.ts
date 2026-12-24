import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from './app';
import { createDatabaseConnection } from './database/db';

describe('SQLite + Express Patient Records API (real persistence & restart)', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'carepal-sqlite-test-'));
  const dbPath = path.join(tmpDir, 'carepal.sqlite');

  afterAll(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('persists patients and multiple assessments across a full server + SQLite restart', async () => {
    // --- SESSION 1: Register patient + 2 assessments ---
    const db1 = createDatabaseConnection(dbPath);
    const app1 = createApp(db1);
    const server1 = app1.listen(0);
    const port1 = (server1.address() as AddressInfo).port;
    const base1 = `http://127.0.0.1:${port1}`;

    try {
      const healthRes = await fetch(`${base1}/api/health`);
      expect(healthRes.status).toBe(200);
      const health = (await healthRes.json()) as { ok: boolean; database: string };
      expect(health.ok).toBe(true);
      expect(health.database).toBe('sqlite');

      // 1. Register new patient
      const pRes = await fetch(`${base1}/api/patients`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: 'Ramesh Kulkarni',
          age_at_registration: 64,
          anatomical_reference: 'male',
          height_cm: 172,
          weight_kg: 74,
        }),
      });
      expect(pRes.status).toBe(201);
      const patient = (await pRes.json()) as { id: string; patient_code: string };
      expect(patient.patient_code).toMatch(/^CP-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/);

      // 2. Save first assessment (respiratory_rate intentionally null)
      const a1Res = await fetch(`${base1}/api/patients/${patient.id}/assessments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recorded_by: 'RN-01',
          height_cm: 172,
          weight_kg: 74,
          systolic_bp: 130,
          diastolic_bp: 85,
          heart_rate_bpm: 84,
          spo2_percent: 97,
          respiratory_rate: null,
          body_temperature_celsius: 36.9,
          blood_glucose: 120,
          glucose_context: 'fasting',
          pain_score: 2,
          pain_region: 'chest',
          notes: 'Initial check-in',
        }),
      });
      expect(a1Res.status).toBe(201);
      const a1 = (await a1Res.json()) as { id: string; respiratory_rate: number | null; bmi: number };
      expect(a1.respiratory_rate).toBeNull();
      expect(a1.bmi).toBe(25);

      // 3. Search by Patient ID and Name
      const byCode = (await (
        await fetch(`${base1}/api/patients?query=${encodeURIComponent(patient.patient_code)}`)
      ).json()) as { rows: { id: string }[]; totalCount: number };
      expect(byCode.totalCount).toBe(1);
      expect(byCode.rows[0].id).toBe(patient.id);

      const byName = (await (
        await fetch(`${base1}/api/patients?query=Kulkarni`)
      ).json()) as { rows: { id: string }[]; totalCount: number };
      expect(byName.totalCount).toBe(1);

      // 4. Add second assessment (ensure first is preserved)
      const a2Res = await fetch(`${base1}/api/patients/${patient.id}/assessments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recorded_by: 'RN-02',
          height_cm: 172,
          weight_kg: 73,
          systolic_bp: 122,
          diastolic_bp: 80,
          heart_rate_bpm: 78,
          spo2_percent: 98,
          respiratory_rate: 16,
          body_temperature_celsius: 36.7,
          blood_glucose: 108,
          glucose_context: 'fasting',
          pain_score: 0,
          pain_region: 'none',
          notes: 'Follow-up check-in',
        }),
      });
      expect(a2Res.status).toBe(201);

      // 5. Reject invalid inputs cleanly (400)
      const badPatient = await fetch(`${base1}/api/patients`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name: '   ' }),
      });
      expect(badPatient.status).toBe(400);

      const badBp = await fetch(`${base1}/api/patients/${patient.id}/assessments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          height_cm: 172,
          weight_kg: 73,
          systolic_bp: 80,
          diastolic_bp: 90,
        }),
      });
      expect(badBp.status).toBe(400);
    } finally {
      await new Promise<void>((resolve) => server1.close(() => resolve()));
      db1.close();
    }

    // --- SESSION 2: Complete restart against same SQLite file ---
    const db2 = createDatabaseConnection(dbPath);
    const app2 = createApp(db2);
    const server2 = app2.listen(0);
    const port2 = (server2.address() as AddressInfo).port;
    const base2 = `http://127.0.0.1:${port2}`;

    try {
      const searchRes = (await (
        await fetch(`${base2}/api/patients?query=Ramesh`)
      ).json()) as {
        rows: { id: string; assessment_count: number }[];
        totalCount: number;
      };
      expect(searchRes.totalCount).toBe(1);
      expect(searchRes.rows[0].assessment_count).toBe(2);

      const patientId = searchRes.rows[0].id;
      const detail = (await (await fetch(`${base2}/api/patients/${patientId}`)).json()) as {
        patient: { full_name: string };
        assessments: { systolic_bp: number; heart_rate_bpm: number }[];
      };
      expect(detail.patient.full_name).toBe('Ramesh Kulkarni');
      expect(detail.assessments).toHaveLength(2);
      const bps = detail.assessments.map((a) => a.systolic_bp).sort((a, b) => a - b);
      expect(bps).toEqual([122, 130]);

      // 6. Soft archive & restore
      const archRes = await fetch(`${base2}/api/patients/${patientId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ archived_at: new Date().toISOString() }),
      });
      expect(archRes.status).toBe(200);

      const activeList = (await (await fetch(`${base2}/api/patients`)).json()) as {
        totalCount: number;
      };
      expect(activeList.totalCount).toBe(0);

      const withArchived = (await (
        await fetch(`${base2}/api/patients?includeArchived=true`)
      ).json()) as { totalCount: number };
      expect(withArchived.totalCount).toBe(1);

      // 7. Delete ONE assessment and confirm the other remains
      const firstAssessId = (detail.assessments as { id: string }[])[0].id;
      const delAssessRes = await fetch(`${base2}/api/assessments/${firstAssessId}`, {
        method: 'DELETE',
      });
      expect(delAssessRes.status).toBe(200);

      const afterOneDelete = (await (
        await fetch(`${base2}/api/patients/${patientId}`)
      ).json()) as { assessments: { id: string }[] };
      expect(afterOneDelete.assessments).toHaveLength(1);

      // 8. Reject patient delete when confirmation Patient ID does not match
      const badDeleteRes = await fetch(`${base2}/api/patients/${patientId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmPatientCode: 'CP-WRONG1' }),
      });
      expect(badDeleteRes.status).toBe(400);

      // 9. Delete complete patient with exact Patient ID
      const pDetail = (await (await fetch(`${base2}/api/patients/${patientId}`)).json()) as {
        patient: { patient_code: string };
      };
      const delPatientRes = await fetch(`${base2}/api/patients/${patientId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmPatientCode: pDetail.patient.patient_code }),
      });
      expect(delPatientRes.status).toBe(200);
      const delPatientBody = (await delPatientRes.json()) as {
        deleted: boolean;
        deletedAssessments: number;
      };
      expect(delPatientBody.deleted).toBe(true);
      expect(delPatientBody.deletedAssessments).toBe(1);

      // 10. Nonexistent IDs return 404
      const notFoundRes = await fetch(`${base2}/api/assessments/${firstAssessId}`, {
        method: 'DELETE',
      });
      expect(notFoundRes.status).toBe(404);
    } finally {
      await new Promise<void>((resolve) => server2.close(() => resolve()));
      db2.close();
    }

    // --- SESSION 3: Restart again and verify deleted records do NOT reappear & 0 orphans ---
    const db3 = createDatabaseConnection(dbPath);
    try {
      const pCount = (db3.prepare('SELECT COUNT(*) AS cnt FROM patients').get() as { cnt: number }).cnt;
      const aCount = (db3.prepare('SELECT COUNT(*) AS cnt FROM patient_assessments').get() as { cnt: number }).cnt;
      const auditCount = (db3.prepare('SELECT COUNT(*) AS cnt FROM audit_logs').get() as { cnt: number }).cnt;
      expect(pCount).toBe(0);
      expect(aCount).toBe(0);
      expect(auditCount).toBe(2);
    } finally {
      db3.close();
    }
  });
});
