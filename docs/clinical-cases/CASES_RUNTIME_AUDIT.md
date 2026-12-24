# CarePal Cases Runtime Audit (`CASES_RUNTIME_AUDIT.md`)

## 1. Scope & Environment Note
- **Target**: `src/pages/CasesPage.tsx`, `src/data/cases/index.ts`, `src/components/ui/OrganInspectorCard.tsx`, `src/components/charts/CaseProgressCharts.tsx`, `src/App.tsx`.
- **Browser Check Note**: Automated headless Chrome (`chrome_devtools` MCP) could not attach in this environment (`DevToolsActivePort` unavailable), so runtime behavior was audited via full static/React/Three.js code inspection, JSON/GLB asset validation against `public/models/systems.json` and `public/models/organs/organs_meta.json`, and Vitest automated validation.

## 2. Identified Failure Points & Root Causes
1. **Uncaught Errors Unmount the Entire React App (`src/App.tsx`)**:
   - `App.tsx` had **no** top-level `ErrorBoundary` around lazy-loaded pages (`CasesPage`, `TreatPage`, `Body3DPage`, `OrgansPage`). Any runtime exception inside `CasesPage` or its child widgets unmounted `<App />` completely, leaving only the `#05080F` background (blank dark screen).
2. **Unprotected Second WebGL `<Canvas>` in `OrganInspectorCard` (`src/pages/CasesPage.tsx` & `src/components/ui/OrganInspectorCard.tsx`)**:
   - `CasesPage.tsx` wrapped `<AnatomyCanvas>` in `<ModelErrorBoundary>`, but `<OrganInspectorCard>` (which mounts a second R3F `<Canvas>` and dynamically calls `useGLTF('/models/organs/organ_<id>.glb')` when switching from `kidney-stone` to `migraine`, `asthma`, `hypertension`, `type2-diabetes`, etc.) had **no** `ErrorBoundary`. Any GLB load error, WebGL context loss, or R3F error inside `OrganInspectorCard` crashed the entire application.
3. **Unguarded Stage Index & Case Data Access (`src/pages/CasesPage.tsx`)**:
   - `stageIdx = Math.min(activeCase.stages.length - 1, Math.floor(caseScrubProgress * activeCase.stages.length))` did not guard against `NaN`, negative values, or empty `stages`, which could yield `currentStage === undefined` and throw `TypeError: Cannot read properties of undefined (reading 'title')`.
4. **Unprotected Chart Rendering (`src/components/charts/CaseProgressCharts.tsx`)**:
   - `CaseProgressCharts` had no `ErrorBoundary` wrapper in `CasesPage.tsx`.
5. **No Common Validated Case Initializer**:
   - `CasesPage.tsx` directly indexed `CASE_VISUAL_META[activeCase.id]` and `activeCase.stages[stageIdx]` without schema validation or non-blocking warning reporting.

## 3. Asset & Mapping Audit (`public/models/systems.json` & `organs_meta.json`)
- All 15 `SPECIAL_CASES` entries have valid `id`, `title`, `category`, `stages`, `treatments`, `redFlags`, and `graphSeries`.
- All 15 `CASE_VISUAL_META` `targetMeshes` exist in `public/models/systems.json`.
- All 11 `organPack` values used by `CASE_VISUAL_META` (`kidneys`, `heart`, `pancreas`, `lungs`, `brain`, `bladder`, `stomach`, `intestine`, `thyroid`) exist in `public/models/organs/organs_meta.json` and have corresponding `public/models/organs/organ_*.glb` files.

## 4. Implemented Fixes
1. Created `src/utils/caseInitializer.ts` (`resolveCaseSession`, `validateAllCases`) for common, validated case initialization with clamped progress, safe stage resolution, and non-blocking validation warnings.
2. Updated `src/pages/CasesPage.tsx` to use `resolveCaseSession`, wrap `<OrganInspectorCard>` and `<CaseProgressCharts>` in `<ModelErrorBoundary>`, and display a dismissible/non-blocking warning banner if any case configuration warning occurs while preserving `kidney-stone` completely.
3. Added `PageErrorBoundary` in `src/App.tsx` with **Retry** and **Return to Home** actions so no page-level error can ever produce a blank dark screen.
4. Added `src/utils/caseInitializer.test.ts` covering all 15 clinical cases, edge-case scrub values (`NaN`, `-1`, `2`), `systems.json` mesh verification, `ORGANS_META` verification, and all 25 `TREATMENT_SCRIPTS`.
