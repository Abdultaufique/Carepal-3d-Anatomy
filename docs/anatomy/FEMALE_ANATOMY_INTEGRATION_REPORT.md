# CarePal Female Anatomy Integration Report (`FEMALE_ANATOMY_INTEGRATION_REPORT.md`)

## 1. Model Completeness Status
- **Male Adult (`male-adult`)**: **Fully available** (all 10 Z-Anatomy GLBs under `public/models/`).
- **Female Adult (`female-adult`)**: **Missing** — no genuine female GLB assets exist in `public/models/female/` in this offline workspace. Per CarePal policy, CarePal does **not** silently render the male model under a Female label or fake female anatomy via scaling/color changes.

## 2. Architectural Changes Implemented
1. **Central Anatomy Model Registry (`src/data/anatomyModelRegistry.ts`)**:
   - Defines `ANATOMY_MODEL_REGISTRY['male-adult']` (`completeness: 'available'`) and `ANATOMY_MODEL_REGISTRY['female-adult']` (`completeness: 'missing'`, listing the 5 required female system groups: External Body, Skeleton & Pelvis, Muscular System, Internal Organs, and Female Reproductive System).
2. **Honest Missing-Asset Handling (`src/scene/ZAnatomyBody.tsx`, `src/scene/AnatomyCanvas.tsx`)**:
   - `ZAnatomyBody` resolves `effectiveSex = anatomicalSex ?? activeAssessment?.sex ?? profile.sex` and refuses to mount male geometry when `modelSpec.completeness === 'missing'`.
   - `AnatomyCanvas` displays a clear **"Female 3D Anatomy Assets Not Installed"** overlay with the list of missing female GLB files and a one-click **"Switch to Male Reference"** button.
3. **Shared `Male | Female` Selector (`src/components/ui/AnatomicalReferenceSelector.tsx`, `src/components/AnatomySidebar.tsx`)**:
   - Replaced hardcoded `"Reference anatomy (male)"` in `AnatomySidebar.tsx` with `<AnatomicalReferenceSelector compact />` and live completeness status.
4. **Nurse Assessment Live Draft Synchronization (`src/pages/NurseAssessmentPage.tsx`)**:
   - Passes `anatomicalSex={sex}` explicitly to `<AnatomyCanvas>` and `<ZAnatomyBody />` so unsaved Male/Female changes update the 3D scene hierarchy immediately.

## 3. Remaining Blockers (Require External Assets & Tools)
- **Female GLB Assets**: Obtain and place licensed female GLBs (e.g., HuBMAP CCF CC BY 4.0 organs + licensed female skin/skeleton/muscles) into `public/models/female/`, and register them in `blender/build_female_body.py`, `blender/validate_female_assembly.py`, and `public/models/female/assembly_manifest.json`.
- **Blender CLI**: Not installed in this environment.
- **Browser Visual Verification**: Chrome DevTools (`DevToolsActivePort`) unavailable in this environment.
