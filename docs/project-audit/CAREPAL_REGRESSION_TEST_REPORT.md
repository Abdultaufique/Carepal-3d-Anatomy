# CarePal Regression Test Report

## Automated Checks Executed
- `npx tsc --noEmit`: **Passed** (0 errors)
- `npm run build` (`tsc -b && vite build`): **Passed**
- `npm run lint` (`oxlint src server`): **Passed** (0 warnings, 0 errors)
- `npm test` (`vitest run`): **Passed** (29 test files, 100 tests passed)

## Coverage Highlights
- Patient Records API & SQLite restart persistence: **Verified working** (`server/patientApi.test.ts`).
- Clinical Cases API, Upload validation, Duplicate rejection, Extraction, Verification gate (`422`), RBAC sharing/revocation (`200`/`403`), SQLite persistence: **Verified working** (`server/clinicalCasesApi.test.ts`).
- Anatomical Asset Registry, Finding Mapper (Tests B–F), and Three.js `Box3` focus calculation: **Verified working** (`src/anatomy/ClinicalFindingMapper.test.ts`).
- Body Measurements BMI & Patient Data sync: **Verified working** (`src/utils/patientMeasurementsSync.test.ts`).
- Live browser screenshot inspection: **Not run in this environment** (Chrome DevTools unavailable).
