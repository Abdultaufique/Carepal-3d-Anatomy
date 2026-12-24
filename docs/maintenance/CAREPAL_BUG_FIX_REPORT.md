# CarePal Bug Fix Report

## Bugs Identified & Fixed Across Recent Tasks
1. **Body Measurements Sync & Card Overlap (`NurseAssessmentPage.tsx`, `BodyMeasurementsDashboard.tsx`, `useAppStore.ts`)**:
   - Fixed stale `profile` reads by introducing `draftPatientPreview` + `activeAssessment` priority resolution.
   - Fixed button/text collision on the Patient Data Body Measurements shortcut card by spanning `col-span-2` and stacking content above the button.
2. **Mobile & Android WebView Overflow (`index.html`, `src/index.css`, `App.tsx`, `TopDisclaimerBar.tsx`, `BottomNav.tsx`)**:
   - Added `viewport-fit=cover`, `100dvh`, `overflow-x: clip`, `safe-area-inset-*` padding, and `touch-none` on `AnatomyCanvas`.
3. **3D Anatomical Highlighting Failure (`ZAnatomyBody.tsx`, `AnatomyAssetRegistry.ts`, `ClinicalFindingMapper.ts`)**:
   - `ZSystemMeshLayer` previously ignored `override.opacity` and failed to fade non-target meshes; updated to apply `override.opacity` and fade non-target meshes to `0.08` during `clinicalFocusActive`.
   - Replaced unverified mesh names (`Radius.r`, `Upper_teeth`, `Lower_teeth`) with verified Z-Anatomy node names from `public/models/systems.json` (`FORE__Radius.r`, `Radius.l`, `Lower first molar tooth.l`, `Lower first molar tooth.r`, `Superior lobe of right lung`, etc.).
4. **React Compiler / Lint Purity & Effect Warnings**:
   - Resolved `set-state-in-effect` and `react(purity)` warnings in `BodyMeasurementsDashboard.tsx`, `CasesPage.tsx`, `ClinicalCaseDetailView.tsx`, and `CreateClinicalCaseModal.tsx` (`0` warnings, `0` errors).
