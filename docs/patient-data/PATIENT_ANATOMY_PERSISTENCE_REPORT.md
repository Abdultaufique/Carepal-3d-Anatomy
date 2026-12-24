# Patient Anatomy Persistence Report

- **SQLite Migration:** Added `server/database/migrations/003_assessment_anatomy_config.sql` (`ALTER TABLE patient_assessments ADD COLUMN anatomy_config_json TEXT;`).
- **Backend & Service:** Updated `server/validators/patientValidator.ts`, `server/repositories/patientRepository.ts`, and `src/services/patientRecordsService.ts` to store and return `anatomy_config_json`.
- **Frontend State & Refresh Persistence:**
  - Created `src/utils/patientAnatomyConfig.ts` (`PatientAnatomyConfig` v1, `captureCurrentAnatomyConfig`, `parseAnatomyConfig`, `applyAnatomyConfigToStores`).
  - Persisted `assessments`, `activeAssessmentId`, and `activeDbPatientId` in `useAppStore` so browser refresh restores the active saved assessment and its exact 3D body configuration.
  - `Reset Body Appearance` resets the preview without deleting or overwriting saved SQLite records until `Save Assessment` is explicitly clicked.
- **Tests:** Verified in `src/utils/patientAnatomyConfig.test.ts` and `server/patientApi.test.ts`.
