import type Database from 'better-sqlite3';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { INITIAL_CLINICAL_TEMPLATES } from '../../src/data/clinicalTemplates';
import { resolveClinicalAnatomyMapping } from '../../src/data/clinicalAnatomyRegistry';
import type {
  AnatomyFindingRecord,
  CaseAuditRecord,
  CaseShareRecord,
  ClinicalCaseDetailBundle,
  ClinicalCaseRecord,
  ClinicalCaseStatus,
  ClinicalCaseTemplate,
  ClinicalDocumentRecord,
  ClinicalObservationRecord,
  ClinicalPermission,
  ClinicalRole,
  DocumentClassification,
  DocumentExtractionRecord,
  FieldVerificationStatus,
  MedicationAdministrationRecord,
  MedicationOrderRecord,
  RecoveryObservationRecord,
  StructuredClinicalExtraction,
  TreatmentEventRecord,
} from '../../src/types/clinicalCases';

export const ROLE_DEFAULT_PERMISSIONS: Record<ClinicalRole, ClinicalPermission[]> = {
  Patient: ['view_case', 'export_records'],
  'Treating Clinician': [
    'view_case',
    'upload_documents',
    'extract_information',
    'review_extraction',
    'correct_information',
    'verify_information',
    'add_observations',
    'add_treatments',
    'add_recovery',
    'export_records',
    'manage_access',
  ],
  Nurse: [
    'view_case',
    'upload_documents',
    'extract_information',
    'review_extraction',
    'add_observations',
    'add_treatments',
    'add_recovery',
  ],
  Physiotherapist: ['view_case', 'add_observations', 'add_treatments', 'add_recovery'],
  'Clinical Record Reviewer': [
    'view_case',
    'review_extraction',
    'correct_information',
    'verify_information',
    'export_records',
  ],
  Administrator: [
    'view_case',
    'upload_documents',
    'extract_information',
    'review_extraction',
    'correct_information',
    'verify_information',
    'add_observations',
    'add_treatments',
    'add_recovery',
    'export_records',
    'manage_access',
    'manage_templates',
  ],
};

export interface ActorContext {
  userId: string;
  role: ClinicalRole;
}

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.jpg', '.jpeg', '.png', '.webp', '.docx']);
const ALLOWED_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export function validateFileSignature(buffer: Buffer, mimeType: string, filename: string): string | null {
  if (!buffer || buffer.length === 0) return 'Uploaded file is empty.';
  if (buffer.length > MAX_UPLOAD_BYTES) return 'File exceeds 15 MB upload size limit.';

  const ext = path.extname(filename).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return `Unsupported file extension "${ext}". Allowed: PDF, JPG, JPEG, PNG, WEBP, DOCX.`;
  }
  if (!ALLOWED_MIMES.has(mimeType)) {
    return `Unsupported MIME type "${mimeType}".`;
  }

  // Magic-byte signature checks
  if (mimeType === 'application/pdf') {
    if (buffer.subarray(0, 4).toString('ascii') !== '%PDF') {
      return 'Invalid or corrupted PDF signature.';
    }
  } else if (mimeType === 'image/png') {
    const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
    if (!buffer.subarray(0, 4).equals(pngSig)) {
      return 'Invalid PNG file signature.';
    }
  } else if (mimeType === 'image/jpeg') {
    if (buffer[0] !== 0xff || buffer[1] !== 0xd8 || buffer[2] !== 0xff) {
      return 'Invalid JPEG file signature.';
    }
  } else if (mimeType === 'image/webp') {
    if (
      buffer.subarray(0, 4).toString('ascii') !== 'RIFF' ||
      buffer.subarray(8, 12).toString('ascii') !== 'WEBP'
    ) {
      return 'Invalid WEBP file signature.';
    }
  } else if (
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    if (buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
      return 'Invalid DOCX archive signature.';
    }
  }

  return null;
}

export class ClinicalCasesRepository {
  private readonly db: Database.Database;
  private readonly uploadsDir: string;

  constructor(db: Database.Database, customUploadsDir?: string) {
    this.db = db;
    const dbDir =
      db.name && db.name !== ':memory:'
        ? path.dirname(db.name)
        : path.resolve(process.cwd(), 'data');
    this.uploadsDir = customUploadsDir ?? path.join(dbDir, 'clinical_uploads');
    fs.mkdirSync(this.uploadsDir, { recursive: true });
    this.seedInitialTemplates();
  }

  getUploadsDir(): string {
    return this.uploadsDir;
  }

  private seedInitialTemplates(): void {
    const countRow = this.db
      .prepare('SELECT COUNT(*) AS cnt FROM case_templates')
      .get() as { cnt: number };
    if (countRow.cnt > 0) return;

    const now = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO case_templates (id, version, category, title, description, config_json, is_active, created_by, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'system', ?, ?)
    `);
    const insertAll = this.db.transaction(() => {
      for (const tpl of INITIAL_CLINICAL_TEMPLATES) {
        stmt.run(
          tpl.id,
          tpl.version,
          tpl.category,
          tpl.title,
          tpl.description,
          JSON.stringify(tpl),
          tpl.isActive ? 1 : 0,
          now,
          now
        );
      }
    });
    insertAll();
  }

  listTemplates(): ClinicalCaseTemplate[] {
    const rows = this.db
      .prepare(
        `SELECT t.config_json
         FROM case_templates t
         INNER JOIN (
           SELECT id, MAX(version) AS max_ver FROM case_templates GROUP BY id
         ) latest ON t.id = latest.id AND t.version = latest.max_ver
         WHERE t.is_active = 1
         ORDER BY t.title ASC`
      )
      .all() as Array<{ config_json: string }>;
    return rows.map((r) => JSON.parse(r.config_json) as ClinicalCaseTemplate);
  }

  saveTemplateVersion(tpl: Omit<ClinicalCaseTemplate, 'version'>, actor: ActorContext): ClinicalCaseTemplate {
    if (actor.role !== 'Administrator') {
      throw new Error('FORBIDDEN: Only Administrators can modify case templates.');
    }
    const latest = this.db
      .prepare('SELECT MAX(version) AS max_ver FROM case_templates WHERE id = ?')
      .get(tpl.id) as { max_ver: number | null };
    const nextVersion = (latest?.max_ver ?? 0) + 1;
    const now = new Date().toISOString();
    const fullTpl: ClinicalCaseTemplate = { ...tpl, version: nextVersion };

    this.db
      .prepare(
        `INSERT INTO case_templates (id, version, category, title, description, config_json, is_active, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        fullTpl.id,
        fullTpl.version,
        fullTpl.category,
        fullTpl.title,
        fullTpl.description,
        JSON.stringify(fullTpl),
        fullTpl.isActive ? 1 : 0,
        actor.userId,
        now,
        now
      );
    return fullTpl;
  }

  getTemplate(id: string, version?: number): ClinicalCaseTemplate | null {
    const row = version
      ? (this.db
          .prepare('SELECT config_json FROM case_templates WHERE id = ? AND version = ?')
          .get(id, version) as { config_json: string } | undefined)
      : (this.db
          .prepare('SELECT config_json FROM case_templates WHERE id = ? ORDER BY version DESC LIMIT 1')
          .get(id) as { config_json: string } | undefined);
    return row ? (JSON.parse(row.config_json) as ClinicalCaseTemplate) : null;
  }

  private logAudit(
    caseId: string,
    actor: ActorContext,
    action: string,
    targetType: string,
    targetId: string,
    details: Record<string, unknown> = {}
  ): void {
    this.db
      .prepare(
        `INSERT INTO case_audit_log (id, case_id, actor_id, actor_role, action, target_type, target_id, details_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        `aud-${crypto.randomUUID()}`,
        caseId,
        actor.userId,
        actor.role,
        action,
        targetType,
        targetId,
        JSON.stringify(details),
        new Date().toISOString()
      );
  }

  assertPermission(caseId: string, actor: ActorContext, permission: ClinicalPermission): void {
    const cRow = this.db
      .prepare('SELECT id, owner_user_id FROM clinical_cases WHERE id = ?')
      .get(caseId) as { id: string; owner_user_id: string } | undefined;
    if (!cRow) {
      throw new Error('NOT_FOUND: Clinical case not found.');
    }

    if (actor.role === 'Administrator' || cRow.owner_user_id === actor.userId) {
      return;
    }

    const share = this.db
      .prepare(
        `SELECT permissions_json, consent_documented, revoked_at
         FROM case_shares
         WHERE case_id = ? AND user_id = ? AND revoked_at IS NULL
         ORDER BY granted_at DESC LIMIT 1`
      )
      .get(caseId, actor.userId) as
      | { permissions_json: string; consent_documented: number; revoked_at: string | null }
      | undefined;

    if (!share || !share.consent_documented) {
      throw new Error(`FORBIDDEN: Actor "${actor.userId}" does not have access to this clinical case.`);
    }

    const perms = JSON.parse(share.permissions_json) as ClinicalPermission[];
    if (!perms.includes(permission)) {
      throw new Error(`FORBIDDEN: Missing permission "${permission}" on case.`);
    }
  }

  private mapCaseRow(row: Record<string, unknown>): ClinicalCaseRecord {
    return {
      id: String(row.id),
      case_code: String(row.case_code),
      patient_id: row.patient_id ? String(row.patient_id) : null,
      patient_alias: String(row.patient_alias ?? ''),
      patient_name: String(row.patient_name ?? ''),
      age: row.age !== null && row.age !== undefined ? Number(row.age) : null,
      sex: (row.sex as ClinicalCaseRecord['sex']) ?? null,
      case_title: String(row.case_title),
      case_category: String(row.case_category),
      affected_body_part: String(row.affected_body_part ?? ''),
      case_status: row.case_status as ClinicalCaseStatus,
      template_id: String(row.template_id),
      template_version: Number(row.template_version ?? 1),
      assigned_professionals: JSON.parse(String(row.assigned_professionals_json || '[]')),
      mode: (row.mode as ClinicalCaseRecord['mode']) || 'educational_demo',
      template_values: JSON.parse(String(row.template_values_json || '{}')),
      planned_recovery_days:
        row.planned_recovery_days !== null && row.planned_recovery_days !== undefined
          ? Number(row.planned_recovery_days)
          : null,
      treatment_start_date: row.treatment_start_date ? String(row.treatment_start_date) : null,
      recovery_source: String(row.recovery_source ?? ''),
      owner_user_id: String(row.owner_user_id),
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
    };
  }

  listCases(actor: ActorContext, filters?: { query?: string; status?: string; category?: string }): ClinicalCaseRecord[] {
    let rows: Record<string, unknown>[];
    if (actor.role === 'Administrator') {
      rows = this.db
        .prepare('SELECT * FROM clinical_cases ORDER BY updated_at DESC')
        .all() as Record<string, unknown>[];
    } else {
      rows = this.db
        .prepare(
          `SELECT DISTINCT c.*
           FROM clinical_cases c
           LEFT JOIN case_shares s ON s.case_id = c.id AND s.user_id = ? AND s.revoked_at IS NULL AND s.consent_documented = 1
           WHERE c.owner_user_id = ? OR s.id IS NOT NULL
           ORDER BY c.updated_at DESC`
        )
        .all(actor.userId, actor.userId) as Record<string, unknown>[];
    }

    let mapped = rows.map((r) => this.mapCaseRow(r));
    if (filters?.status && filters.status !== 'All') {
      mapped = mapped.filter((c) => c.case_status === filters.status);
    }
    if (filters?.category && filters.category !== 'All') {
      mapped = mapped.filter((c) => c.case_category === filters.category);
    }
    if (filters?.query?.trim()) {
      const q = filters.query.toLowerCase().trim();
      mapped = mapped.filter(
        (c) =>
          c.case_code.toLowerCase().includes(q) ||
          c.case_title.toLowerCase().includes(q) ||
          c.patient_alias.toLowerCase().includes(q) ||
          c.affected_body_part.toLowerCase().includes(q) ||
          c.case_category.toLowerCase().includes(q)
      );
    }
    return mapped;
  }

  createCase(
    input: {
      patient_id?: string | null;
      patient_alias?: string;
      patient_name?: string;
      age?: number | null;
      sex?: 'male' | 'female' | 'child' | null;
      case_title: string;
      template_id: string;
      affected_body_part?: string;
      mode?: 'educational_demo' | 'authorized_patient';
      assigned_professionals?: string[];
      template_values?: Record<string, string | number>;
    },
    actor: ActorContext
  ): ClinicalCaseRecord {
    const tpl = this.getTemplate(input.template_id);
    if (!tpl) {
      throw new Error(`VALIDATION: Unknown case template "${input.template_id}".`);
    }

    if (input.patient_id) {
      const pExists = this.db
        .prepare('SELECT id FROM patients WHERE id = ?')
        .get(input.patient_id);
      if (!pExists) {
        throw new Error('VALIDATION: Referenced patient_id does not exist.');
      }
    }

    const id = `cc-${crypto.randomUUID()}`;
    const caseCode = `CC-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const now = new Date().toISOString();

    const tx = this.db.transaction(() => {
      this.db
        .prepare(
          `INSERT INTO clinical_cases (
            id, case_code, patient_id, patient_alias, patient_name, age, sex,
            case_title, case_category, affected_body_part, case_status,
            template_id, template_version, assigned_professionals_json, mode,
            template_values_json, owner_user_id, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Draft', ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          id,
          caseCode,
          input.patient_id ?? null,
          input.patient_alias?.trim() || 'Anonymous Alias',
          input.patient_name?.trim() || '',
          input.age ?? null,
          input.sex ?? null,
          input.case_title.trim(),
          tpl.category,
          input.affected_body_part?.trim() || '',
          tpl.id,
          tpl.version,
          JSON.stringify(input.assigned_professionals ?? [actor.userId]),
          input.mode ?? 'educational_demo',
          JSON.stringify(input.template_values ?? {}),
          actor.userId,
          now,
          now
        );

      this.logAudit(id, actor, 'CASE_CREATED', 'clinical_case', id, {
        templateId: tpl.id,
        templateVersion: tpl.version,
        mode: input.mode ?? 'educational_demo',
      });
    });
    tx();

    const row = this.db.prepare('SELECT * FROM clinical_cases WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    return this.mapCaseRow(row);
  }

  updateCaseFields(
    caseId: string,
    patch: {
      case_title?: string;
      patient_alias?: string;
      age?: number | null;
      sex?: 'male' | 'female' | 'child' | null;
      template_id?: string;
      affected_body_part?: string;
      template_values?: Record<string, string | number>;
    },
    actor: ActorContext
  ): ClinicalCaseRecord {
    this.assertPermission(caseId, actor, 'upload_documents');
    const existing = this.db.prepare('SELECT * FROM clinical_cases WHERE id = ?').get(caseId) as
      | Record<string, unknown>
      | undefined;
    if (!existing) throw new Error('NOT_FOUND: Clinical case not found.');

    let nextTemplateId = String(existing.template_id);
    let nextTemplateVersion = Number(existing.template_version ?? 1);
    let nextCategory = String(existing.case_category);
    if (patch.template_id && patch.template_id !== nextTemplateId) {
      const tpl = this.getTemplate(patch.template_id);
      if (tpl) {
        nextTemplateId = tpl.id;
        nextTemplateVersion = tpl.version;
        nextCategory = tpl.category;
      }
    }

    const now = new Date().toISOString();
    this.db.transaction(() => {
      this.db
        .prepare(
          `UPDATE clinical_cases
           SET case_title = ?, patient_alias = ?, age = ?, sex = ?,
               template_id = ?, template_version = ?, case_category = ?,
               affected_body_part = ?, template_values_json = ?, updated_at = ?
           WHERE id = ?`
        )
        .run(
          patch.case_title?.trim() || String(existing.case_title),
          patch.patient_alias !== undefined ? patch.patient_alias : String(existing.patient_alias),
          patch.age !== undefined ? patch.age : existing.age,
          patch.sex !== undefined ? patch.sex : existing.sex,
          nextTemplateId,
          nextTemplateVersion,
          nextCategory,
          patch.affected_body_part !== undefined
            ? patch.affected_body_part
            : String(existing.affected_body_part),
          patch.template_values !== undefined
            ? JSON.stringify(patch.template_values)
            : String(existing.template_values_json || '{}'),
          now,
          caseId
        );
      this.logAudit(caseId, actor, 'CASE_FIELDS_UPDATED', 'clinical_case', caseId, patch);
    })();

    const row = this.db.prepare('SELECT * FROM clinical_cases WHERE id = ?').get(caseId) as Record<
      string,
      unknown
    >;
    return this.mapCaseRow(row);
  }

  saveUploadedDocument(
    caseId: string,
    file: { originalname: string; mimetype: string; buffer: Buffer },
    actor: ActorContext,
    documentType: DocumentClassification = 'Unknown / Needs Manual Classification'
  ): ClinicalDocumentRecord {
    this.assertPermission(caseId, actor, 'upload_documents');
    const err = validateFileSignature(file.buffer, file.mimetype, file.originalname);
    if (err) {
      throw new Error(`VALIDATION: ${err}`);
    }

    const checksum = crypto.createHash('sha256').update(file.buffer).digest('hex');
    const duplicate = this.db
      .prepare('SELECT id, original_filename FROM clinical_documents WHERE case_id = ? AND checksum_sha256 = ?')
      .get(caseId, checksum) as { id: string; original_filename: string } | undefined;
    if (duplicate) {
      throw new Error(`DUPLICATE: File "${file.originalname}" matches existing document "${duplicate.original_filename}".`);
    }

    const docId = `doc-${crypto.randomUUID()}`;
    const ext = path.extname(file.originalname).toLowerCase();
    const safeDiskName = `${docId}${ext}`;
    const diskPath = path.join(this.uploadsDir, safeDiskName);
    fs.writeFileSync(diskPath, file.buffer);

    const caseRow = this.db
      .prepare('SELECT patient_id, case_status FROM clinical_cases WHERE id = ?')
      .get(caseId) as { patient_id: string | null; case_status: ClinicalCaseStatus };
    const now = new Date().toISOString();

    const tx = this.db.transaction(() => {
      this.db
        .prepare(
          `INSERT INTO clinical_documents (
            id, case_id, original_filename, mime_type, file_reference, file_size_bytes,
            page_count, document_type, upload_status, processing_status, uploaded_by,
            associated_patient_id, checksum_sha256, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, 1, ?, 'uploaded', 'pending', ?, ?, ?, ?)`
        )
        .run(
          docId,
          caseId,
          file.originalname,
          file.mimetype,
          safeDiskName,
          file.buffer.length,
          documentType,
          actor.userId,
          caseRow.patient_id,
          checksum,
          now
        );

      if (caseRow.case_status === 'Draft') {
        this.db
          .prepare(`UPDATE clinical_cases SET case_status = 'Documents Uploaded', updated_at = ? WHERE id = ?`)
          .run(now, caseId);
      } else {
        this.db.prepare('UPDATE clinical_cases SET updated_at = ? WHERE id = ?').run(now, caseId);
      }

      this.logAudit(caseId, actor, 'DOCUMENT_UPLOADED', 'clinical_document', docId, {
        filename: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.buffer.length,
      });
    });
    tx();

    return this.getDocumentRecord(docId)!;
  }

  getDocumentRecord(docId: string): ClinicalDocumentRecord | null {
    const r = this.db
      .prepare('SELECT * FROM clinical_documents WHERE id = ?')
      .get(docId) as Record<string, unknown> | undefined;
    if (!r) return null;
    return {
      id: String(r.id),
      case_id: String(r.case_id),
      original_filename: String(r.original_filename),
      mime_type: String(r.mime_type),
      file_size_bytes: Number(r.file_size_bytes),
      page_count: Number(r.page_count),
      document_type: r.document_type as DocumentClassification,
      document_date: r.document_date ? String(r.document_date) : null,
      upload_status: String(r.upload_status),
      processing_status: String(r.processing_status),
      uploaded_by: String(r.uploaded_by),
      associated_patient_id: r.associated_patient_id ? String(r.associated_patient_id) : null,
      checksum_sha256: String(r.checksum_sha256),
      created_at: String(r.created_at),
    };
  }

  getDocumentDiskPath(docId: string): { diskPath: string; mimeType: string; filename: string; caseId: string } | null {
    const r = this.db
      .prepare('SELECT case_id, file_reference, mime_type, original_filename FROM clinical_documents WHERE id = ?')
      .get(docId) as
      | { case_id: string; file_reference: string; mime_type: string; original_filename: string }
      | undefined;
    if (!r) return null;
    return {
      caseId: r.case_id,
      diskPath: path.join(this.uploadsDir, path.basename(r.file_reference)),
      mimeType: r.mime_type,
      filename: r.original_filename,
    };
  }

  deleteDocument(docId: string, actor: ActorContext): void {
    const doc = this.getDocumentRecord(docId);
    if (!doc) throw new Error('NOT_FOUND: Document not found.');
    this.assertPermission(doc.case_id, actor, 'upload_documents');

    const disk = this.getDocumentDiskPath(docId);
    this.db.transaction(() => {
      this.db.prepare('DELETE FROM clinical_documents WHERE id = ?').run(docId);
      this.logAudit(doc.case_id, actor, 'DOCUMENT_DELETED', 'clinical_document', docId, {
        filename: doc.original_filename,
      });
    })();

    if (disk && fs.existsSync(disk.diskPath)) {
      fs.unlinkSync(disk.diskPath);
    }
  }

  classifyDocument(docId: string, classification: DocumentClassification, actor: ActorContext): ClinicalDocumentRecord {
    const doc = this.getDocumentRecord(docId);
    if (!doc) throw new Error('NOT_FOUND: Document not found.');
    this.assertPermission(doc.case_id, actor, 'upload_documents');

    this.db.transaction(() => {
      this.db
        .prepare('UPDATE clinical_documents SET document_type = ? WHERE id = ?')
        .run(classification, docId);
      this.logAudit(doc.case_id, actor, 'DOCUMENT_CLASSIFIED', 'clinical_document', docId, {
        classification,
      });
    })();
    return this.getDocumentRecord(docId)!;
  }

  saveExtraction(
    docId: string,
    result: {
      provider: string;
      model: string;
      schemaVersion: string;
      extraction: StructuredClinicalExtraction;
    },
    actor: ActorContext
  ): DocumentExtractionRecord {
    const doc = this.getDocumentRecord(docId);
    if (!doc) throw new Error('NOT_FOUND: Document not found.');
    this.assertPermission(doc.case_id, actor, 'extract_information');

    const extId = `ext-${crypto.randomUUID()}`;
    const now = new Date().toISOString();

    this.db.transaction(() => {
      this.db
        .prepare(
          `INSERT INTO document_extractions (
            id, document_id, provider, model, schema_version, extraction_json,
            extraction_status, review_status, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, 'completed', 'pending_review', ?)`
        )
        .run(
          extId,
          docId,
          result.provider,
          result.model,
          result.schemaVersion,
          JSON.stringify(result.extraction),
          now
        );

      this.db
        .prepare(
          `UPDATE clinical_documents
           SET document_type = ?, document_date = ?, page_count = ?, processing_status = 'extracted'
           WHERE id = ?`
        )
        .run(
          result.extraction.documentClassification,
          result.extraction.documentDate || null,
          result.extraction.pageCount || 1,
          docId
        );

      this.db
        .prepare(`UPDATE clinical_cases SET case_status = 'Awaiting Verification', updated_at = ? WHERE id = ?`)
        .run(now, doc.case_id);

      this.logAudit(doc.case_id, actor, 'EXTRACTION_COMPLETED', 'document_extraction', extId, {
        documentId: docId,
        provider: result.provider,
        model: result.model,
      });
    })();

    return this.getExtractionRecord(extId)!;
  }

  getExtractionRecord(extId: string): DocumentExtractionRecord | null {
    const r = this.db
      .prepare('SELECT * FROM document_extractions WHERE id = ?')
      .get(extId) as Record<string, unknown> | undefined;
    if (!r) return null;
    return {
      id: String(r.id),
      document_id: String(r.document_id),
      provider: String(r.provider),
      model: String(r.model),
      schema_version: String(r.schema_version),
      extraction: JSON.parse(String(r.extraction_json)) as StructuredClinicalExtraction,
      extraction_status: String(r.extraction_status),
      review_status: r.review_status as DocumentExtractionRecord['review_status'],
      reviewed_by: r.reviewed_by ? String(r.reviewed_by) : null,
      reviewed_at: r.reviewed_at ? String(r.reviewed_at) : null,
      created_at: String(r.created_at),
    };
  }

  reviewAndApproveExtraction(
    extId: string,
    reviewedExtraction: StructuredClinicalExtraction,
    actor: ActorContext
  ): ClinicalCaseDetailBundle {
    const ext = this.getExtractionRecord(extId);
    if (!ext) throw new Error('NOT_FOUND: Extraction not found.');
    const doc = this.getDocumentRecord(ext.document_id);
    if (!doc) throw new Error('NOT_FOUND: Document not found.');

    this.assertPermission(doc.case_id, actor, 'verify_information');

    // Enforce verification rule: low/unreadable medication orders or administrations cannot be silently accepted
    for (const ord of reviewedExtraction.medicationOrders) {
      if (
        (ord.confidence === 'low' || ord.confidence === 'unreadable') &&
        ord.verificationStatus !== 'verified' &&
        ord.verificationStatus !== 'corrected' &&
        ord.verificationStatus !== 'rejected'
      ) {
        throw new Error(
          `VERIFICATION_REQUIRED: Medication order "${ord.medicationName}" has ${ord.confidence} confidence and must be manually corrected, verified, or rejected before approval.`
        );
      }
    }

    const now = new Date().toISOString();

    this.db.transaction(() => {
      this.db
        .prepare(
          `UPDATE document_extractions
           SET extraction_json = ?, review_status = 'verified', reviewed_by = ?, reviewed_at = ?
           WHERE id = ?`
        )
        .run(JSON.stringify(reviewedExtraction), actor.userId, now, extId);

      // Persist verified vitals (never combine different timestamps)
      const obsStmt = this.db.prepare(`
        INSERT INTO clinical_observations (
          id, case_id, observation_category, observation_type, raw_value, normalized_value, unit,
          original_written_value, observed_date, observed_time, observed_at,
          source_document_id, source_page, source_snippet, confidence, verification_status, provenance, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const v of reviewedExtraction.vitalObservations) {
        if (v.verificationStatus === 'rejected') continue;
        const prov =
          v.verificationStatus === 'corrected' ? 'human_corrected' : 'human_verified';
        const verStatus: FieldVerificationStatus =
          v.verificationStatus === 'corrected' ? 'corrected' : 'verified';
        const obsAt = `${v.observedDate || doc.document_date || now.slice(0, 10)}T${v.observedTime || '00:00'}:00`;
        obsStmt.run(
          `obs-${crypto.randomUUID()}`,
          doc.case_id,
          'vital',
          v.observationType,
          v.rawValue,
          v.normalizedValue,
          v.unit,
          v.originalWrittenValue,
          v.observedDate,
          v.observedTime,
          obsAt,
          doc.id,
          v.sourcePage || 1,
          v.sourceSnippet || '',
          v.confidence,
          verStatus,
          prov,
          now
        );
      }

      for (const n of reviewedExtraction.nursingObservations) {
        if (n.verificationStatus === 'rejected') continue;
        const prov =
          n.verificationStatus === 'corrected' ? 'human_corrected' : 'human_verified';
        const verStatus: FieldVerificationStatus =
          n.verificationStatus === 'corrected' ? 'corrected' : 'verified';
        const obsAt = `${n.observedDate || doc.document_date || now.slice(0, 10)}T${n.observedTime || '00:00'}:00`;
        obsStmt.run(
          `obs-${crypto.randomUUID()}`,
          doc.case_id,
          'nursing',
          n.observationType,
          n.summary,
          n.summary,
          '',
          n.sourceSnippet || n.summary,
          n.observedDate,
          n.observedTime,
          obsAt,
          doc.id,
          n.sourcePage || 1,
          n.sourceSnippet || '',
          n.confidence,
          verStatus,
          prov,
          now
        );
      }

      // Persist medication orders separately from administrations
      const ordStmt = this.db.prepare(`
        INSERT INTO medication_orders (
          id, case_id, medication_name, brand, strength, dose, unit, route, frequency,
          prescribed_start_date, prescribed_end_date, prescriber, status,
          source_document_id, source_page, confidence, verification_status, provenance, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Prescribed', ?, ?, ?, ?, ?, ?)
      `);
      for (const m of reviewedExtraction.medicationOrders) {
        if (m.verificationStatus === 'rejected') continue;
        const prov = m.verificationStatus === 'corrected' ? 'human_corrected' : 'human_verified';
        ordStmt.run(
          `mord-${crypto.randomUUID()}`,
          doc.case_id,
          m.medicationName,
          m.brand,
          m.strength,
          m.dose,
          m.unit,
          m.route,
          m.frequency,
          m.prescribedStartDate,
          m.prescribedEndDate,
          m.prescriber,
          doc.id,
          m.sourcePage || 1,
          m.confidence,
          m.verificationStatus === 'corrected' ? 'corrected' : 'verified',
          prov,
          now
        );
      }

      const admStmt = this.db.prepare(`
        INSERT INTO medication_administrations (
          id, case_id, order_id, medication_name, dose, unit, route,
          administered_at, administration_status, operator_id,
          source_document_id, source_page, confidence, verification_status, provenance, created_at
        ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const a of reviewedExtraction.medicationAdministrations) {
        if (a.verificationStatus === 'rejected') continue;
        const prov = a.verificationStatus === 'corrected' ? 'human_corrected' : 'human_verified';
        const admAt = `${a.administeredDate || doc.document_date || now.slice(0, 10)}T${a.administeredTime || '00:00'}:00`;
        admStmt.run(
          `madm-${crypto.randomUUID()}`,
          doc.case_id,
          a.medicationName,
          a.dose,
          a.unit,
          a.route,
          admAt,
          a.administrationStatus,
          a.operatorId,
          doc.id,
          a.sourcePage || 1,
          a.confidence,
          a.verificationStatus === 'corrected' ? 'corrected' : 'verified',
          prov,
          now
        );
      }

      // Treatment events & documented recovery duration
      let plannedDays: number | null = null;
      let startDate: string | null = null;
      const trtStmt = this.db.prepare(`
        INSERT INTO treatment_events (
          id, case_id, intervention, procedure_name, treatment_date, body_region, laterality,
          anatomical_structure_id, device_used, cast_details, surgical_details, follow_up_instructions,
          documented_duration_days, stage, source_document_id, source_page, verification_status, provenance, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'during', ?, ?, ?, ?, ?)
      `);
      for (const t of reviewedExtraction.treatmentsAndProcedures) {
        if (t.verificationStatus === 'rejected') continue;
        const mapping = resolveClinicalAnatomyMapping(t.anatomicalStructure, t.laterality);
        if (t.documentedDurationDays && !plannedDays) {
          plannedDays = t.documentedDurationDays;
          startDate = t.treatmentDate || doc.document_date || now.slice(0, 10);
        }
        trtStmt.run(
          `trt-${crypto.randomUUID()}`,
          doc.case_id,
          t.intervention,
          t.procedureName,
          t.treatmentDate || doc.document_date || now.slice(0, 10),
          t.bodyRegion || mapping.bodyRegion,
          t.laterality || mapping.laterality,
          mapping.anatomicalStructureId,
          t.deviceUsed,
          t.castDetails,
          t.surgicalDetails,
          t.followUpInstructions,
          t.documentedDurationDays,
          doc.id,
          t.sourcePage || 1,
          t.verificationStatus === 'corrected' ? 'corrected' : 'verified',
          t.verificationStatus === 'corrected' ? 'human_corrected' : 'human_verified',
          now
        );
      }

      // Anatomy findings
      const anatStmt = this.db.prepare(`
        INSERT INTO anatomy_findings (
          id, case_id, anatomical_structure_id, display_name, anatomical_system,
          laterality, body_region, finding_summary, clinical_status,
          available_3d_asset, asset_mesh_names_json, source_finding_id,
          source_document_id, verification_status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Documented', ?, ?, ?, ?, 'verified', ?)
      `);
      for (const af of reviewedExtraction.anatomicalTargets) {
        const mapped = resolveClinicalAnatomyMapping(af.structureName, af.laterality);
        anatStmt.run(
          `anat-${crypto.randomUUID()}`,
          doc.case_id,
          mapped.anatomicalStructureId,
          mapped.displayName,
          mapped.anatomicalSystem,
          mapped.laterality,
          af.region || mapped.bodyRegion,
          af.finding,
          mapped.available3dAsset ? 1 : 0,
          JSON.stringify(mapped.assetMeshNames),
          extId,
          doc.id,
          now
        );
      }

      // Recovery observations
      const recStmt = this.db.prepare(`
        INSERT INTO recovery_observations (
          id, case_id, metric, value, unit, observation_kind, observed_at,
          notes, source_document_id, verification_status, created_at
        ) VALUES (?, ?, ?, ?, '', 'observed_improvement', ?, ?, ?, 'verified', ?)
      `);
      for (const rec of reviewedExtraction.recoveryObservations) {
        if (rec.verificationStatus === 'rejected') continue;
        recStmt.run(
          `rec-${crypto.randomUUID()}`,
          doc.case_id,
          rec.metric,
          rec.observation,
          rec.observedDate || now.slice(0, 10),
          rec.sourceSnippet || '',
          doc.id,
          now
        );
      }

      const bodyPartSummary =
        reviewedExtraction.anatomicalTargets.map((a) => a.structureName).join(', ') || '';

      this.db
        .prepare(
          `UPDATE clinical_cases
           SET case_status = 'Verified',
               affected_body_part = CASE WHEN affected_body_part = '' THEN ? ELSE affected_body_part END,
               planned_recovery_days = COALESCE(planned_recovery_days, ?),
               treatment_start_date = COALESCE(treatment_start_date, ?),
               recovery_source = CASE WHEN ? IS NOT NULL THEN ? ELSE recovery_source END,
               updated_at = ?
           WHERE id = ?`
        )
        .run(
          bodyPartSummary,
          plannedDays,
          startDate,
          plannedDays,
          doc.original_filename,
          now,
          doc.case_id
        );

      this.logAudit(doc.case_id, actor, 'EXTRACTION_VERIFIED_AND_SAVED', 'document_extraction', extId, {
        documentId: doc.id,
        vitalsCount: reviewedExtraction.vitalObservations.length,
        nursingCount: reviewedExtraction.nursingObservations.length,
        ordersCount: reviewedExtraction.medicationOrders.length,
        adminCount: reviewedExtraction.medicationAdministrations.length,
      });
    })();

    return this.getCaseBundle(doc.case_id, actor)!;
  }

  addObservation(
    caseId: string,
    input: {
      observation_category: 'vital' | 'nursing';
      observation_type: string;
      raw_value: string;
      unit?: string;
      observed_date: string;
      observed_time: string;
    },
    actor: ActorContext
  ): ClinicalObservationRecord {
    this.assertPermission(caseId, actor, 'add_observations');
    const id = `obs-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const obsAt = `${input.observed_date}T${input.observed_time || '00:00'}:00`;

    this.db.transaction(() => {
      this.db
        .prepare(
          `INSERT INTO clinical_observations (
            id, case_id, observation_category, observation_type, raw_value, normalized_value,
            unit, original_written_value, observed_date, observed_time, observed_at,
            source_document_id, source_page, source_snippet, confidence, verification_status, provenance, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 1, 'Manual clinical entry', 'high', 'verified', 'manual', ?)`
        )
        .run(
          id,
          caseId,
          input.observation_category,
          input.observation_type,
          input.raw_value,
          input.raw_value,
          input.unit ?? '',
          input.raw_value,
          input.observed_date,
          input.observed_time,
          obsAt,
          now
        );
      this.db.prepare('UPDATE clinical_cases SET updated_at = ? WHERE id = ?').run(now, caseId);
      this.logAudit(caseId, actor, 'OBSERVATION_ADDED', 'clinical_observation', id, input);
    })();

    return this.db.prepare('SELECT * FROM clinical_observations WHERE id = ?').get(id) as ClinicalObservationRecord;
  }

  addShare(
    caseId: string,
    input: { user_id: string; user_label: string; role: ClinicalRole; consent_documented: boolean },
    actor: ActorContext
  ): CaseShareRecord {
    this.assertPermission(caseId, actor, 'manage_access');
    const id = `shr-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const perms = ROLE_DEFAULT_PERMISSIONS[input.role];

    this.db.transaction(() => {
      this.db
        .prepare(
          `INSERT INTO case_shares (
            id, case_id, user_id, user_label, role, permissions_json,
            consent_documented, granted_by, granted_at, revoked_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`
        )
        .run(
          id,
          caseId,
          input.user_id,
          input.user_label,
          input.role,
          JSON.stringify(perms),
          input.consent_documented ? 1 : 0,
          actor.userId,
          now
        );
      this.logAudit(caseId, actor, 'ACCESS_GRANTED', 'case_share', id, {
        userId: input.user_id,
        role: input.role,
        consentDocumented: input.consent_documented,
      });
    })();

    return {
      id,
      case_id: caseId,
      user_id: input.user_id,
      user_label: input.user_label,
      role: input.role,
      permissions: perms,
      consent_documented: input.consent_documented,
      granted_by: actor.userId,
      granted_at: now,
      revoked_at: null,
    };
  }

  revokeShare(caseId: string, shareId: string, actor: ActorContext): void {
    this.assertPermission(caseId, actor, 'manage_access');
    const now = new Date().toISOString();
    this.db.transaction(() => {
      this.db
        .prepare('UPDATE case_shares SET revoked_at = ? WHERE id = ? AND case_id = ?')
        .run(now, shareId, caseId);
      this.logAudit(caseId, actor, 'ACCESS_REVOKED', 'case_share', shareId, {});
    })();
  }

  getCaseBundle(caseId: string, actor: ActorContext): ClinicalCaseDetailBundle | null {
    this.assertPermission(caseId, actor, 'view_case');
    const cRow = this.db.prepare('SELECT * FROM clinical_cases WHERE id = ?').get(caseId) as
      | Record<string, unknown>
      | undefined;
    if (!cRow) return null;

    const caseRecord = this.mapCaseRow(cRow);
    const template = this.getTemplate(caseRecord.template_id, caseRecord.template_version);

    const docRows = this.db
      .prepare('SELECT * FROM clinical_documents WHERE case_id = ? ORDER BY created_at DESC')
      .all(caseId) as Record<string, unknown>[];
    const documents = docRows.map((d) => this.getDocumentRecord(String(d.id))!);

    const extRows = this.db
      .prepare(
        `SELECT e.* FROM document_extractions e
         INNER JOIN clinical_documents d ON d.id = e.document_id
         WHERE d.case_id = ?
         ORDER BY e.created_at DESC`
      )
      .all(caseId) as Record<string, unknown>[];
    const extractions = extRows.map((e) => this.getExtractionRecord(String(e.id))!);

    const observations = this.db
      .prepare('SELECT * FROM clinical_observations WHERE case_id = ? ORDER BY observed_at ASC')
      .all(caseId) as ClinicalObservationRecord[];

    const medicationOrders = this.db
      .prepare('SELECT * FROM medication_orders WHERE case_id = ? ORDER BY created_at ASC')
      .all(caseId) as MedicationOrderRecord[];

    const medicationAdministrations = this.db
      .prepare('SELECT * FROM medication_administrations WHERE case_id = ? ORDER BY administered_at ASC')
      .all(caseId) as MedicationAdministrationRecord[];

    const treatmentEvents = this.db
      .prepare('SELECT * FROM treatment_events WHERE case_id = ? ORDER BY treatment_date ASC')
      .all(caseId) as TreatmentEventRecord[];

    const anatRows = this.db
      .prepare('SELECT * FROM anatomy_findings WHERE case_id = ? ORDER BY created_at ASC')
      .all(caseId) as Record<string, unknown>[];
    const anatomyFindings: AnatomyFindingRecord[] = anatRows.map((a) => ({
      id: String(a.id),
      case_id: String(a.case_id),
      anatomical_structure_id: String(a.anatomical_structure_id),
      display_name: String(a.display_name),
      anatomical_system: String(a.anatomical_system),
      laterality: String(a.laterality),
      body_region: String(a.body_region),
      finding_summary: String(a.finding_summary),
      clinical_status: String(a.clinical_status),
      available_3d_asset: Boolean(a.available_3d_asset),
      asset_mesh_names: JSON.parse(String(a.asset_mesh_names_json || '[]')),
      source_finding_id: String(a.source_finding_id),
      source_document_id: a.source_document_id ? String(a.source_document_id) : null,
      verification_status: a.verification_status as FieldVerificationStatus,
      created_at: String(a.created_at),
    }));

    const recoveryObservations = this.db
      .prepare('SELECT * FROM recovery_observations WHERE case_id = ? ORDER BY observed_at ASC')
      .all(caseId) as RecoveryObservationRecord[];

    const shareRows = this.db
      .prepare('SELECT * FROM case_shares WHERE case_id = ? ORDER BY granted_at DESC')
      .all(caseId) as Record<string, unknown>[];
    const shares: CaseShareRecord[] = shareRows.map((s) => ({
      id: String(s.id),
      case_id: String(s.case_id),
      user_id: String(s.user_id),
      user_label: String(s.user_label),
      role: s.role as ClinicalRole,
      permissions: JSON.parse(String(s.permissions_json || '[]')),
      consent_documented: Boolean(s.consent_documented),
      granted_by: String(s.granted_by),
      granted_at: String(s.granted_at),
      revoked_at: s.revoked_at ? String(s.revoked_at) : null,
    }));

    const auditRows = this.db
      .prepare('SELECT * FROM case_audit_log WHERE case_id = ? ORDER BY created_at DESC LIMIT 200')
      .all(caseId) as Record<string, unknown>[];
    const auditLog: CaseAuditRecord[] = auditRows.map((a) => ({
      id: String(a.id),
      case_id: String(a.case_id),
      actor_id: String(a.actor_id),
      actor_role: String(a.actor_role),
      action: String(a.action),
      target_type: String(a.target_type),
      target_id: String(a.target_id),
      details: JSON.parse(String(a.details_json || '{}')),
      created_at: String(a.created_at),
    }));

    this.logAudit(caseId, actor, 'CASE_VIEWED', 'clinical_case', caseId, {});

    return {
      caseRecord,
      template,
      documents,
      extractions,
      observations,
      medicationOrders,
      medicationAdministrations,
      treatmentEvents,
      anatomyFindings,
      recoveryObservations,
      shares,
      auditLog,
    };
  }
}
