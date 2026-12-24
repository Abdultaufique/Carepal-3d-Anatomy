import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './app';
import { createDatabaseConnection } from './database/db';
import { GeminiDemoExtractionProvider } from './services/extractionProvider';

// Minimal valid 1x1 PNG bytes for synthetic upload tests
const TINY_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

const TINY_PNG_VARIANT_2 = Buffer.concat([TINY_PNG, Buffer.from('00', 'hex')]);
const TINY_PNG_VARIANT_3 = Buffer.concat([TINY_PNG, Buffer.from('01', 'hex')]);
const TINY_PNG_VARIANT_4 = Buffer.concat([TINY_PNG, Buffer.from('02', 'hex')]);

describe('Clinical Cases API, Extraction, Verification, RBAC & SQLite Persistence', () => {
  let tmpDir: string;
  let dbPath: string;

  beforeAll(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'carepal-clinical-cases-'));
    dbPath = path.join(tmpDir, 'carepal.sqlite');
  });

  afterAll(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  async function withServer<T>(fn: (baseUrl: string) => Promise<T>): Promise<T> {
    const db = createDatabaseConnection(dbPath);
    const app = createApp(db);
    const server = app.listen(0);
    await new Promise<void>((resolve) => server.once('listening', resolve));
    const port = (server.address() as AddressInfo).port;
    try {
      return await fn(`http://127.0.0.1:${port}`);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      db.close();
    }
  }

  it('handles Nursing Progress extraction, manual correction, approval, duplicate detection, RBAC sharing/revocation, and SQLite persistence across restart', async () => {
    let createdCaseId = '';
    let docId = '';
    let shareId = '';

    await withServer(async (baseUrl) => {
      // 1. Create General Medicine case
      const createRes = await fetch(`${baseUrl}/api/clinical-cases`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-carepal-user-id': 'clinician-1',
          'x-carepal-role': 'Treating Clinician',
        },
        body: JSON.stringify({
          case_title: 'Synthetic Nursing Progress Case A',
          template_id: 'general-medicine',
          patient_alias: 'Synthetic Patient Alias A',
          age: 58,
          sex: 'female',
          mode: 'educational_demo',
        }),
      });
      expect(createRes.status).toBe(201);
      const { caseRecord } = await createRes.json();
      createdCaseId = caseRecord.id;

      // 2. Upload synthetic nursing note PNG
      const form = new FormData();
      form.append('files', new Blob([TINY_PNG], { type: 'image/png' }), 'synthetic_nursing_note.png');
      const uploadRes = await fetch(`${baseUrl}/api/clinical-cases/${createdCaseId}/documents`, {
        method: 'POST',
        headers: { 'x-carepal-user-id': 'clinician-1', 'x-carepal-role': 'Treating Clinician' },
        body: form,
      });
      expect(uploadRes.status).toBe(201);
      const { documents } = await uploadRes.json();
      docId = documents[0].id;

      // Duplicate file detection -> 409
      const dupForm = new FormData();
      dupForm.append('files', new Blob([TINY_PNG], { type: 'image/png' }), 'dup_nursing_note.png');
      const dupRes = await fetch(`${baseUrl}/api/clinical-cases/${createdCaseId}/documents`, {
        method: 'POST',
        headers: { 'x-carepal-user-id': 'clinician-1', 'x-carepal-role': 'Treating Clinician' },
        body: dupForm,
      });
      expect(dupRes.status).toBe(409);

      // 3. Extract via MockExtractionProvider
      const extRes = await fetch(`${baseUrl}/api/clinical-cases/documents/${docId}/extract`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-carepal-user-id': 'clinician-1',
          'x-carepal-role': 'Treating Clinician',
        },
        body: JSON.stringify({ provider: 'mock' }),
      });
      expect(extRes.status).toBe(201);
      const { extractionRecord } = await extRes.json();
      expect(extractionRecord.extraction.documentClassification).toBe('Nursing Progress Notes');
      // Separate timestamps preserved (08:00 and 16:00)
      expect(extractionRecord.extraction.vitalObservations.length).toBeGreaterThanOrEqual(4);
      // Medication administration kept separate from orders
      expect(extractionRecord.extraction.medicationOrders.length).toBe(0);
      expect(extractionRecord.extraction.medicationAdministrations.length).toBe(1);

      // 4. Correct an extracted vital manually & approve
      const reviewed = structuredClone(extractionRecord.extraction);
      reviewed.vitalObservations[0].rawValue = '130';
      reviewed.vitalObservations[0].normalizedValue = '130';
      reviewed.vitalObservations[0].verificationStatus = 'corrected';

      const appRes = await fetch(`${baseUrl}/api/clinical-cases/extractions/${extractionRecord.id}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-carepal-user-id': 'clinician-1',
          'x-carepal-role': 'Treating Clinician',
        },
        body: JSON.stringify({ extraction: reviewed }),
      });
      expect(appRes.status).toBe(200);
      const bundle = await appRes.json();
      expect(bundle.caseRecord.case_status).toBe('Verified');
      expect(bundle.observations[0].provenance).toBe('human_corrected');
      expect(bundle.observations[0].source_document_id).toBe(docId);

      // 5. Unauthorized user blocked (403)
      const unauthRes = await fetch(`${baseUrl}/api/clinical-cases/${createdCaseId}`, {
        headers: { 'x-carepal-user-id': 'stranger-99', 'x-carepal-role': 'Nurse' },
      });
      expect(unauthRes.status).toBe(403);

      // 6. Share with nurse-02 with documented consent -> 200, then revoke -> 403
      const shareRes = await fetch(`${baseUrl}/api/clinical-cases/${createdCaseId}/shares`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-carepal-user-id': 'clinician-1',
          'x-carepal-role': 'Treating Clinician',
        },
        body: JSON.stringify({
          user_id: 'nurse-02',
          user_label: 'Ward Nurse 02',
          role: 'Nurse',
          consent_documented: true,
        }),
      });
      expect(shareRes.status).toBe(201);
      const { share } = await shareRes.json();
      shareId = share.id;

      const nurseOk = await fetch(`${baseUrl}/api/clinical-cases/${createdCaseId}`, {
        headers: { 'x-carepal-user-id': 'nurse-02', 'x-carepal-role': 'Nurse' },
      });
      expect(nurseOk.status).toBe(200);

      await fetch(`${baseUrl}/api/clinical-cases/${createdCaseId}/shares/${shareId}`, {
        method: 'DELETE',
        headers: { 'x-carepal-user-id': 'clinician-1', 'x-carepal-role': 'Treating Clinician' },
      });

      const nurseRevoked = await fetch(`${baseUrl}/api/clinical-cases/${createdCaseId}`, {
        headers: { 'x-carepal-user-id': 'nurse-02', 'x-carepal-role': 'Nurse' },
      });
      expect(nurseRevoked.status).toBe(403);
    });

    // 7. Reopen DB + server -> verify SQLite persistence
    await withServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/clinical-cases/${createdCaseId}`, {
        headers: { 'x-carepal-user-id': 'clinician-1', 'x-carepal-role': 'Treating Clinician' },
      });
      expect(res.status).toBe(200);
      const bundle = await res.json();
      expect(bundle.observations.length).toBeGreaterThanOrEqual(6);
      expect(bundle.medicationAdministrations.length).toBe(1);
    });
  });

  it('supports Fracture (Orthopedic), Dental-only, and Ambiguous Handwriting verification gates', async () => {
    await withServer(async (baseUrl) => {
      // Example B: Fracture Report
      const orthoRes = await fetch(`${baseUrl}/api/clinical-cases`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-carepal-user-id': 'clinician-1' },
        body: JSON.stringify({
          case_title: 'Left Radius Fracture',
          template_id: 'orthopedics-fracture',
          sex: 'male',
        }),
      });
      const orthoCase = (await orthoRes.json()).caseRecord;

      const f1 = new FormData();
      f1.append('files', new Blob([TINY_PNG_VARIANT_2], { type: 'image/png' }), 'fracture_ortho_xray.png');
      const u1 = await fetch(`${baseUrl}/api/clinical-cases/${orthoCase.id}/documents`, {
        method: 'POST',
        headers: { 'x-carepal-user-id': 'clinician-1' },
        body: f1,
      });
      const d1 = (await u1.json()).documents[0];
      const e1 = await fetch(`${baseUrl}/api/clinical-cases/documents/${d1.id}/extract`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-carepal-user-id': 'clinician-1' },
        body: JSON.stringify({ provider: 'mock' }),
      });
      const ext1 = (await e1.json()).extractionRecord;
      const app1 = await fetch(`${baseUrl}/api/clinical-cases/extractions/${ext1.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-carepal-user-id': 'clinician-1' },
        body: JSON.stringify({ extraction: ext1.extraction }),
      });
      const orthoBundle = await app1.json();
      expect(orthoBundle.anatomyFindings[0].asset_mesh_names).toEqual(['Radius.l']);
      expect(orthoBundle.caseRecord.planned_recovery_days).toBe(42);
      expect(orthoBundle.treatmentEvents[0].surgical_details).toBe('');

      // Example C: Dental-only case
      const dentalRes = await fetch(`${baseUrl}/api/clinical-cases`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-carepal-user-id': 'clinician-1' },
        body: JSON.stringify({
          case_title: 'Lower Right Molar Cavity',
          template_id: 'dental-cavity',
        }),
      });
      const dentalCase = (await dentalRes.json()).caseRecord;
      const f2 = new FormData();
      f2.append('files', new Blob([TINY_PNG_VARIANT_3], { type: 'image/png' }), 'dental_cavity_record.png');
      const u2 = await fetch(`${baseUrl}/api/clinical-cases/${dentalCase.id}/documents`, {
        method: 'POST',
        headers: { 'x-carepal-user-id': 'clinician-1' },
        body: f2,
      });
      const d2 = (await u2.json()).documents[0];
      const e2 = await fetch(`${baseUrl}/api/clinical-cases/documents/${d2.id}/extract`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-carepal-user-id': 'clinician-1' },
        body: JSON.stringify({ provider: 'mock' }),
      });
      const ext2 = (await e2.json()).extractionRecord;
      expect(ext2.extraction.vitalObservations.length).toBe(0);

      // Example E: Ambiguous Handwriting blocks silent approval (422)
      const ambRes = await fetch(`${baseUrl}/api/clinical-cases`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-carepal-user-id': 'clinician-1' },
        body: JSON.stringify({
          case_title: 'Ambiguous Rx',
          template_id: 'general-medicine',
        }),
      });
      const ambCase = (await ambRes.json()).caseRecord;
      const f3 = new FormData();
      f3.append('files', new Blob([TINY_PNG_VARIANT_4], { type: 'image/png' }), 'ambiguous_rx.png');
      const u3 = await fetch(`${baseUrl}/api/clinical-cases/${ambCase.id}/documents`, {
        method: 'POST',
        headers: { 'x-carepal-user-id': 'clinician-1' },
        body: f3,
      });
      const d3 = (await u3.json()).documents[0];
      const e3 = await fetch(`${baseUrl}/api/clinical-cases/documents/${d3.id}/extract`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-carepal-user-id': 'clinician-1' },
        body: JSON.stringify({ provider: 'mock' }),
      });
      const ext3 = (await e3.json()).extractionRecord;
      const silentApprove = await fetch(`${baseUrl}/api/clinical-cases/extractions/${ext3.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-carepal-user-id': 'clinician-1' },
        body: JSON.stringify({ extraction: ext3.extraction }),
      });
      expect(silentApprove.status).toBe(422);
    });
  });

  it('blocks real patient uploads to GeminiDemoExtractionProvider by default', async () => {
    const provider = new GeminiDemoExtractionProvider();
    await expect(
      provider.classifyAndExtract({
        documentId: 'doc-1',
        originalFilename: 'real.png',
        mimeType: 'image/png',
        filePath: '',
        caseMode: 'authorized_patient',
      })
    ).rejects.toThrow(/ALLOW_REAL_PATIENT_GEMINI_UPLOADS=false/);
  });
});
