# Patient Data Privacy and Access Report

## Backend RBAC Enforcement (`server/repositories/clinicalCasesRepository.ts`, `server/routes/clinicalCasesRoutes.ts`)
- Roles supported: `Patient`, `Treating Clinician`, `Nurse`, `Physiotherapist`, `Clinical Record Reviewer`, `Administrator`.
- Every case, document, attachment stream, extraction, observation, share, and export endpoint calls `assertPermission(caseId, actor, permission)` on the backend.
- Sharing requires `consent_documented` and can be revoked at any time (`DELETE /api/clinical-cases/:caseId/shares/:shareId`), immediately blocking subsequent access (`403 Forbidden`).
- All case views, uploads, extractions, approvals, shares, and revocations are recorded in `case_audit_log`.

## Features Not Yet Safe for Live Clinical Production
- The `GeminiDemoExtractionProvider` is restricted to synthetic or de-identified educational demonstration documents.
- `ApprovedClinicalExtractionProvider` must be implemented and connected to a contracted, compliant clinical NLP service before processing real patient records in production.
- Production deployment should front the API with verified authentication/JWT identity rather than demo actor headers.
