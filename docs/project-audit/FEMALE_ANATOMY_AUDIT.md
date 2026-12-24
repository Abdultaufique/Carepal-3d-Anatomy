# CarePal Female Anatomy Audit (`FEMALE_ANATOMY_AUDIT.md`)

## 1. Existing GLB Asset Inventory (`public/models/`)
- Present in workspace (all Z-Anatomy male base):
  - `skin.glb`, `skeleton.glb`, `muscles.glb`, `organs.glb`, `vessels.glb`, `nervous.glb`, `mouth_throat.glb`, `ear.glb`, `arm_right.glb`, `repro_male.glb`
  - `public/models/organs/organ_*.glb` (11 organs, male-atlas base)
  - `public/models/props/prop_*.glb` (8 props)
- **Missing Female GLBs**: No `public/models/female/` directory or female GLB assets exist in this offline workspace (missing female skin, female pelvis/skeleton, female muscles, female organs, and female reproductive system: uterus, cervix, vagina, bilateral ovaries, fallopian tubes).

## 2. Architectural Issues Found & Fixed
1. **`models.json` had `female-adult.glbUrl: null`** and `ZAnatomyBody.tsx` ignored `selectedModelId`, always loading the static male GLBs while only hiding `repro_male.glb`.
   - **Fix**: Created centralized `src/data/anatomyModelRegistry.ts` (`ANATOMY_MODEL_REGISTRY`) distinguishing `male-adult` (`completeness: 'available'`) and `female-adult` (`completeness: 'missing'`). `ZAnatomyBody.tsx` no longer silently renders male geometry under a Female label when female assets are missing; instead it displays an explicit missing-asset notice.
2. **No shared `Male | Female` selector**:
   - **Fix**: Added `src/components/ui/AnatomicalReferenceSelector.tsx` integrated into `AnatomySidebar.tsx`, `SettingsPage.tsx`, and `NurseAssessmentPage.tsx`.
3. **Nurse Assessment unsaved `sex` state desync**:
   - **Fix**: `NurseAssessmentPage.tsx` now passes `anatomicalSex={sex}` explicitly to `<ZAnatomyBody />` so live unsaved changes immediately reflect in the 3D preview hierarchy (`explicit prop -> activeAssessment.sex -> profile.sex`).
4. **Environment Blockers for Phase 2, 3, 5, 13, 14**:
   - Offline workspace (no network access to download HuBMAP CCF female GLBs; Kabe-Tech is commercial/restricted).
   - Blender CLI is not installed (`Get-Command blender` unavailable).
   - Chrome DevTools (`DevToolsActivePort`) is unavailable for browser screenshot capture.
