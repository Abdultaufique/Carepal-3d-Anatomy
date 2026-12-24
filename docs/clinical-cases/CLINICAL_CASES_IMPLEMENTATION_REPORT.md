# Clinical Cases Implementation Report

## Overview
Replaced the static demo `Cases` catalog in the active UI with **Clinical Cases** — a document-driven, template-configurable, RBAC-protected clinical case management, 3D anatomy, treatment, and recovery workspace.

## Modified & Added Files
- **Navigation & Routing**: `src/data/i18n.ts`, `src/components/layout/BottomNav.tsx`, `src/App.tsx` (`/clinical-cases` route support and `Clinical Cases` label).
- **Dashboard & UI**: `src/pages/CasesPage.tsx`, `src/components/clinical/ClinicalCaseDetailView.tsx`, `src/components/clinical/DocumentUploadAndReview.tsx`.
- **Types, Templates & Anatomy Registry**: `src/types/clinicalCases.ts`, `src/data/clinicalTemplates.ts`, `src/data/clinicalAnatomyRegistry.ts`.
- **Frontend Service**: `src/services/clinicalCasesService.ts`.
- **Backend & Database**: `server/database/migrations/004_clinical_cases.sql`, `server/database/db.ts`, `server/repositories/clinicalCasesRepository.ts`, `server/services/extractionProvider.ts`, `server/routes/clinicalCasesRoutes.ts`, `server/app.ts`.
- **Tests**: `server/clinicalCasesApi.test.ts`.

## Known Limitations
- Live browser screenshot capture was not run in this environment because Chrome DevTools is unavailable.
- Real patient document uploads to Gemini Developer API are blocked by default (`ALLOW_REAL_PATIENT_GEMINI_UPLOADS=false`) until an approved clinical extraction provider is configured.
