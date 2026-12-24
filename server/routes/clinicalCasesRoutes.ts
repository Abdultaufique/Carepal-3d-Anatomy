import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import multer from 'multer';
import {
  CLINICAL_ROLES,
  DOCUMENT_CLASSIFICATIONS,
  type ClinicalRole,
  type DocumentClassification,
  type StructuredClinicalExtraction,
} from '../../src/types/clinicalCases';
import {
  ClinicalCasesRepository,
  MAX_UPLOAD_BYTES,
  type ActorContext,
} from '../repositories/clinicalCasesRepository';
import { resolveExtractionProvider } from '../services/extractionProvider';

function parseActor(req: Request): ActorContext {
  const userIdHeader = req.header('x-carepal-user-id')?.trim();
  const roleHeader = req.header('x-carepal-role')?.trim() as ClinicalRole | undefined;
  const role: ClinicalRole =
    roleHeader && CLINICAL_ROLES.includes(roleHeader) ? roleHeader : 'Treating Clinician';
  return {
    userId: userIdHeader || 'demo-clinician',
    role,
  };
}

function handleError(res: Response, err: unknown) {
  const message = err instanceof Error ? err.message : 'Unexpected server error.';
  if (message.startsWith('FORBIDDEN:')) {
    return res.status(403).json({ error: message.replace('FORBIDDEN:', '').trim() });
  }
  if (message.startsWith('NOT_FOUND:')) {
    return res.status(404).json({ error: message.replace('NOT_FOUND:', '').trim() });
  }
  if (message.startsWith('DUPLICATE:')) {
    return res.status(409).json({ error: message.replace('DUPLICATE:', '').trim() });
  }
  if (message.startsWith('VERIFICATION_REQUIRED:')) {
    return res.status(422).json({ error: message.replace('VERIFICATION_REQUIRED:', '').trim() });
  }
  if (message.startsWith('VALIDATION:')) {
    return res.status(400).json({ error: message.replace('VALIDATION:', '').trim() });
  }
  return res.status(400).json({ error: message });
}

export function createClinicalCasesRoutes(repo: ClinicalCasesRepository) {
  const router = express.Router();
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_UPLOAD_BYTES, files: 10 },
  });

  // Extraction provider status (never exposes GEMINI_API_KEY)
  router.get('/clinical-extraction/status', (_req, res) => {
    const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY);
    res.json({
      geminiDemoEnabled: process.env.GEMINI_DEMO_EXTRACTION_ENABLED !== 'false',
      allowRealPatientGemini: process.env.ALLOW_REAL_PATIENT_GEMINI_UPLOADS === 'true',
      geminiModel: process.env.GEMINI_MODEL || 'gemini-helium',
      geminiKeyConfigured: hasGeminiKey,
      activeDefaultProvider:
        process.env.GEMINI_DEMO_EXTRACTION_ENABLED !== 'false' && hasGeminiKey
          ? 'GeminiDemoExtractionProvider'
          : 'MockExtractionProvider',
    });
  });

  // Templates (configuration-driven)
  router.get('/clinical-templates', (_req, res) => {
    res.json({ templates: repo.listTemplates() });
  });

  router.post('/clinical-templates', (req, res) => {
    try {
      const actor = parseActor(req);
      const saved = repo.saveTemplateVersion(req.body, actor);
      res.status(201).json({ template: saved });
    } catch (err) {
      handleError(res, err);
    }
  });

  // Cases CRUD
  router.get('/clinical-cases', (req, res) => {
    try {
      const actor = parseActor(req);
      const cases = repo.listCases(actor, {
        query: typeof req.query.query === 'string' ? req.query.query : undefined,
        status: typeof req.query.status === 'string' ? req.query.status : undefined,
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
      });
      res.json({ cases });
    } catch (err) {
      handleError(res, err);
    }
  });

  router.post('/clinical-cases', (req, res) => {
    try {
      const actor = parseActor(req);
      const created = repo.createCase(req.body, actor);
      res.status(201).json({ caseRecord: created });
    } catch (err) {
      handleError(res, err);
    }
  });

  router.get('/clinical-cases/:caseId', (req, res) => {
    try {
      const actor = parseActor(req);
      const bundle = repo.getCaseBundle(req.params.caseId, actor);
      if (!bundle) return res.status(404).json({ error: 'Clinical case not found.' });
      res.json(bundle);
    } catch (err) {
      handleError(res, err);
    }
  });

  router.patch('/clinical-cases/:caseId', (req, res) => {
    try {
      const actor = parseActor(req);
      const updated = repo.updateCaseFields(req.params.caseId, req.body, actor);
      res.json({ caseRecord: updated });
    } catch (err) {
      handleError(res, err);
    }
  });

  // Upload documents (protected storage, magic-byte validation, duplicate detection)
  router.post('/clinical-cases/:caseId/documents', (req, res) => {
    upload.array('files', 10)(req, res, (multerErr) => {
      if (multerErr) {
        return res.status(400).json({ error: multerErr.message });
      }
      try {
        const actor = parseActor(req);
        const files = (req.files as Express.Multer.File[]) || [];
        if (files.length === 0) {
          return res.status(400).json({ error: 'No files provided for upload.' });
        }
        const docTypeRaw = typeof req.body?.documentType === 'string' ? req.body.documentType : '';
        const documentType: DocumentClassification = DOCUMENT_CLASSIFICATIONS.includes(
          docTypeRaw as DocumentClassification
        )
          ? (docTypeRaw as DocumentClassification)
          : 'Unknown / Needs Manual Classification';

        const savedDocs = files.map((f) =>
          repo.saveUploadedDocument(
            req.params.caseId,
            { originalname: f.originalname, mimetype: f.mimetype, buffer: f.buffer },
            actor,
            documentType
          )
        );
        return res.status(201).json({ documents: savedDocs });
      } catch (err) {
        return handleError(res, err);
      }
    });
  });

  // Protected attachment content stream (enforces view_case permission)
  router.get('/clinical-cases/documents/:docId/content', (req, res) => {
    try {
      const actor = parseActor(req);
      const disk = repo.getDocumentDiskPath(req.params.docId);
      if (!disk) return res.status(404).json({ error: 'Document not found.' });
      repo.assertPermission(disk.caseId, actor, 'view_case');
      if (!fs.existsSync(disk.diskPath)) {
        return res.status(404).json({ error: 'Stored attachment file missing.' });
      }
      res.setHeader('Content-Type', disk.mimeType);
      res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(disk.filename)}"`);
      return fs.createReadStream(disk.diskPath).pipe(res);
    } catch (err) {
      return handleError(res, err);
    }
  });

  router.delete('/clinical-cases/documents/:docId', (req, res) => {
    try {
      const actor = parseActor(req);
      repo.deleteDocument(req.params.docId, actor);
      res.json({ deleted: true });
    } catch (err) {
      handleError(res, err);
    }
  });

  router.patch('/clinical-cases/documents/:docId/classify', (req, res) => {
    try {
      const actor = parseActor(req);
      const classification = req.body?.documentType as DocumentClassification;
      if (!DOCUMENT_CLASSIFICATIONS.includes(classification)) {
        return res.status(400).json({ error: 'Invalid document classification.' });
      }
      const doc = repo.classifyDocument(req.params.docId, classification, actor);
      res.json({ document: doc });
    } catch (err) {
      handleError(res, err);
    }
  });

  // AI Classification + Extraction
  router.post('/clinical-cases/documents/:docId/extract', async (req, res) => {
    try {
      const actor = parseActor(req);
      const doc = repo.getDocumentRecord(req.params.docId);
      if (!doc) return res.status(404).json({ error: 'Document not found.' });
      repo.assertPermission(doc.case_id, actor, 'extract_information');

      const bundle = repo.getCaseBundle(doc.case_id, actor)!;
      const disk = repo.getDocumentDiskPath(doc.id)!;

      const preferred =
        req.body?.provider === 'mock' || req.body?.provider === 'gemini' || req.body?.provider === 'approved'
          ? req.body.provider
          : undefined;
      const provider = resolveExtractionProvider(preferred);

      const result = await provider.classifyAndExtract({
        documentId: doc.id,
        originalFilename: doc.original_filename,
        mimeType: doc.mime_type,
        filePath: disk.diskPath,
        caseMode: bundle.caseRecord.mode,
        manualClassification:
          doc.document_type !== 'Unknown / Needs Manual Classification'
            ? doc.document_type
            : undefined,
        syntheticTextHint: typeof req.body?.syntheticTextHint === 'string' ? req.body.syntheticTextHint : undefined,
      });

      const saved = repo.saveExtraction(doc.id, result, actor);
      return res.status(201).json({ extractionRecord: saved });
    } catch (err) {
      return handleError(res, err);
    }
  });

  // Human review & approval of extraction
  router.post('/clinical-cases/extractions/:extId/approve', (req, res) => {
    try {
      const actor = parseActor(req);
      const reviewed = req.body?.extraction as StructuredClinicalExtraction;
      if (!reviewed) {
        return res.status(400).json({ error: 'Missing reviewed extraction payload.' });
      }
      const updatedBundle = repo.reviewAndApproveExtraction(req.params.extId, reviewed, actor);
      return res.json(updatedBundle);
    } catch (err) {
      return handleError(res, err);
    }
  });

  // Manual observation entry
  router.post('/clinical-cases/:caseId/observations', (req, res) => {
    try {
      const actor = parseActor(req);
      const obs = repo.addObservation(req.params.caseId, req.body, actor);
      res.status(201).json({ observation: obs });
    } catch (err) {
      handleError(res, err);
    }
  });

  // Sharing & RBAC
  router.post('/clinical-cases/:caseId/shares', (req, res) => {
    try {
      const actor = parseActor(req);
      const share = repo.addShare(req.params.caseId, req.body, actor);
      res.status(201).json({ share });
    } catch (err) {
      handleError(res, err);
    }
  });

  router.delete('/clinical-cases/:caseId/shares/:shareId', (req, res) => {
    try {
      const actor = parseActor(req);
      repo.revokeShare(req.params.caseId, req.params.shareId, actor);
      res.json({ revoked: true });
    } catch (err) {
      handleError(res, err);
    }
  });

  // Export case report JSON
  router.get('/clinical-cases/:caseId/export', (req, res) => {
    try {
      const actor = parseActor(req);
      repo.assertPermission(req.params.caseId, actor, 'export_records');
      const bundle = repo.getCaseBundle(req.params.caseId, actor);
      if (!bundle) return res.status(404).json({ error: 'Clinical case not found.' });
      res.json({
        exportedAt: new Date().toISOString(),
        disclaimer: 'Educational simulation, not medical advice.',
        ...bundle,
      });
    } catch (err) {
      handleError(res, err);
    }
  });

  return router;
}
