# Patient Data → Insights Body Measurements Synchronization Report

## Root Cause
Previously, `src/components/bmi/BodyMeasurementsDashboard.tsx` read `profile.heightCm`, `profile.weightKg`, `profile.age`, and `profile.sex` from `useAppStore`, ignoring the active patient assessment (`activeAssessmentId` / `assessments`), live unsaved Patient Data form edits, and circumference measurements (`waistCm`, `hipCm`, `chestCm`).

## Implemented Architecture
1. **Single Source of Truth (`src/stores/useAppStore.ts`)**:
   - Added non-persisted `draftPatientPreview` (`DraftPatientPreview | null`) and `setDraftPatientPreview`.
   - Added non-persisted `bodyMeasurementsReturnToNurse` (`boolean`) and `setBodyMeasurementsReturnToNurse`.
   - `draftPatientPreview` is excluded from Zustand `persist` (`partialize`) so keystroke previews never create duplicate SQLite or localStorage records.
2. **Patient Data Live Sync & Shortcut (`src/pages/NurseAssessmentPage.tsx`)**:
   - Synchronizes `patientName`, `age`, `sex`, `heightCm`, `weightKg`, `waistCm`, `hipCm`, and `chestCm` into `draftPatientPreview` via `useEffect`.
   - Added a compact **Body Measurements** shortcut card below the Waist/Hip/Chest inputs showing live Height, Weight, BMI, and a **View Body Measurements →** button that navigates directly to `Insights → Body Measurements` with `bodyMeasurementsReturnToNurse` enabled.
3. **Synchronized Body Measurements Dashboard (`src/components/bmi/BodyMeasurementsDashboard.tsx`)**:
   - Resolves measurements in priority order: `draftPatientPreview ?? activeAssessment ?? profile`.
   - Displays patient name, age, sex, height, weight, BMI (with pediatric `< 18` years clinical note when applicable), last updated timestamp, and Waist / Hip / Chest values (`Not recorded` when `null`, with zero fabricated defaults).
   - Passes `waistCm`, `hipCm`, `chestCm`, `sex`, and `ageYears` into `useBodyMorph` for the 3D body preview.
4. **Return Navigation (`src/pages/InsightsPage.tsx`)**:
   - Pressing **Back** in `BodyMeasurementsDashboard` when opened from Patient Data returns directly to the Patient Data tab (`activeTab = 'nurse'`) while preserving active patient state.
