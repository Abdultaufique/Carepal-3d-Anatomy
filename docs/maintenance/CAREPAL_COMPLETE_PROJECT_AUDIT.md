# CarePal Complete Project Audit

## Architecture Inventory
- **Frontend**: React 19 + TypeScript + Vite 8 + Tailwind CSS 4 + Zustand 5 + Three.js (`@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`).
- **Entry & Routing**: `index.html`, `src/main.tsx`, `src/App.tsx` (tab-based navigation with `/clinical-cases`, `/embed`, `/qa`, `/selftest` path handling).
- **Primary Pages**:
  - `src/pages/NurseAssessmentPage.tsx` (Patient Data landing page + integrated Body 3D controls)
  - `src/pages/PatientRecordsPage.tsx` (SQLite-backed patient & assessment records + PDF export)
  - `src/pages/OrgansPage.tsx` (Organ Explorer)
  - `src/pages/TreatPage.tsx` (25 treatment scripts + 3D oral/route animation)
  - `src/pages/CasesPage.tsx` (Clinical Cases dashboard + upload-first AI extraction + 7-tab case detail)
  - `src/pages/InsightsPage.tsx` (Health Categories, VitalsDetailView, BodyMeasurementsDashboard)
  - `src/pages/SettingsPage.tsx`, `ServicesPage.tsx`, `CaloriesPage.tsx`, `QaHarnessPage.tsx`, `SelfTestPage.tsx`.
- **Backend**: Express 5 + `better-sqlite3` (`server/app.ts`, `server/index.ts`) with modular `database/migrations/`, `repositories/`, `controllers/`, `routes/`, `services/`, and `validators/`.
- **AI Extraction**: `server/services/extractionProvider.ts` (`@google/genai` `GeminiDemoExtractionProvider`, `MockExtractionProvider`, `ApprovedClinicalExtractionProvider`).
