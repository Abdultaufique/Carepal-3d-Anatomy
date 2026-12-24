# CarePal Unused Files Report

## Category A — Verified Unused (Safely Deleted)
All 13 files below had `0` static, dynamic, test, or route references across `src/`, `server/`, `index.html`, and `package.json`:
- `src/pages/HomePage.tsx` (replaced by Patient Data landing in Task 61)
- `src/pages/Body3DPage.tsx` (integrated into Patient Data in Task 64)
- `src/App.css`, `src/assets/hero.png`, `src/assets/react.svg`, `src/assets/vite.svg` (unused Vite starter assets)
- `src/components/ConditionSidebar.tsx` (removed in Task 14)
- `src/components/vitals/PatientPhysiologyViewer.tsx`, `src/components/vitals/VitalCard.tsx`
- `src/components/medicine/MedicineSimulatorPanel.tsx`
- `src/components/charts/CaseProgressCharts.tsx`, `src/scenes/KidneyStoneOverlay.tsx` (legacy static CasesPage components)
- `src/data/conditions.ts`

## Category B — Preserved Pending Explicit Confirmation
- `public/models/female_sources/` (~150+ BoneHub raw `.stl` files and intermediate `.glb` downloads from Task 44; runtime uses `public/models/female/*.glb`, preserved until user confirms removal).
- `src/data/cases/*.json`, `src/data/cases/index.ts`, `src/utils/caseEstimator.ts`, `src/utils/caseInitializer.ts` (actively tested by `caseEstimator.test.ts` and `caseInitializer.test.ts`).
- Root markdown reports from earlier tasks (preserved as project documentation).
