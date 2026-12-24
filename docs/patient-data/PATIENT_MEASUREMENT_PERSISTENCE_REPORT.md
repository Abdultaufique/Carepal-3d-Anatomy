# Patient Measurement Persistence Report

## Separation of Live Preview vs. Saved Records
- **Live Draft Preview**: Editing Height, Weight, Age, Sex, Waist, Hip, or Chest in `NurseAssessmentPage.tsx` updates `draftPatientPreview` in memory (`useAppStore`) so `Insights → Body Measurements` reflects changes immediately without writing to SQLite on every keystroke.
- **Explicit Persistence**: Clicking **Save Assessment** persists the patient record and assessment measurements (including `height_cm`, `weight_kg`, `bmi`, and `anatomy_config_json`) to SQLite via `server/patientRoutes.ts` and `assessments` in `useAppStore`.
- **Null Circumference Handling**: Unentered `waistCm`, `hipCm`, and `chestCm` remain `null` and render as `Not recorded` in `BodyMeasurementsDashboard.tsx` without fabricated defaults.
- **Server & SQLite Restart Verification**: `server/patientApi.test.ts` verifies that patients and multiple assessments persist across a full server + SQLite restart.
