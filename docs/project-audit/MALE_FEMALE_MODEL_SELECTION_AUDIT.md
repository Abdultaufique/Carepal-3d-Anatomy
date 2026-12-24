# Male & Female Model Selection Audit

## 1. Root Causes Identified

### A. Active Assessment Override in `ZAnatomyBody`, `AnatomyCanvas`, and `OrganDetailViewer`
- `src/scene/ZAnatomyBody.tsx`, `src/scene/AnatomyCanvas.tsx`, and `src/components/anatomy/OrganDetailViewer.tsx` compute:
  `effectiveSex = anatomicalSex ?? activeAssessment?.sex ?? profile.sex`
- Previously, `useAppStore.setProfileSex(sex)` updated `profile.sex` and `selectedModelId`, **but left `activeAssessmentId` non-null** if a patient assessment was active.
- Result: Clicking `Female` in `AnatomicalReferenceSelector` (`AnatomySidebar`) or `SettingsPage` changed the UI label and `profile.sex`, while `activeAssessment?.sex` (`'male'`) continued forcing `ZAnatomyBody` and `OrganDetailViewer` to render the **Male** model.
- Additionally, `AnatomicalReferenceSelector` read `profile.sex` directly instead of `effectiveSex` (`activeAssessment?.sex ?? profile.sex`), causing UI/3D state desynchronization.

### B. Stale Selection & Missing Loading Transition on Sex Switch
- Switching `effectiveSex` between `'male'` and `'female'` did not clear `selectedOrganMesh` or `isolateOrgan` in `useExplorerStore`, nor did it wrap the sex-specific root in a dedicated keyed `<Suspense>` loading boundary.
- `OpenAnatomyFemaleBody.tsx` also lacked a `'reproductive'` preset filter for female reproductive/mammary structures (`uterus`, `ovary_l`, `ovary_r`, `fallopian_tubes`, `vagina`, `breast_l`, `breast_r`).

### C. Asset Comparison: Male vs Female GLBs
Inspection of the actual GLB files on disk:
- **Male (`male-adult`, Z-Anatomy CC BY-SA 4.0):**
  - `public/models/skin.glb` (`shell_src.001`): 18,228 verts, 36,412 tris, height `1.688 m` (`y: 0.012..1.701`)
  - `public/models/skeleton.glb`: 241 meshes, height `1.696 m` (`y: 0.009..1.705`)
  - `public/models/muscles.glb`: 439 meshes
  - `public/models/repro_male.glb`: 10 meshes (`Corpus cavernosum of penis`, `Prostate`, `Testis.l/.r`, etc.)
- **Female (`female-adult`, Open Anatomy 3D + BoneHub CC BY 4.0):**
  - `public/models/female/anatomy-female.glb` (hash `2eee011f8cb7`, 133 meshes):
    - `skin`: 32,109 verts, 64,214 tris (distinct female external skin vs `anatomy-male-ref.glb` `25248bef02f0` with 20,846 verts)
    - Female reproductive/mammary meshes: `breast_l`, `breast_r`, `uterus`, `ovary_l`, `ovary_r`, `fallopian_tubes`, `vagina`
    - **Verified Limitation (Phase 5):** Inside `anatomy-female.glb`, the `muscles`, `vessels`, `nerves`, and non-reproductive `organs` share the Open Anatomy 3D base geometry with `anatomy-male-ref.glb` (e.g., `chest_muscles_l`: 2,700 verts in both). No separate female-specific muscle GLB is present in the bundle; this is now explicitly documented in `anatomyModelRegistry.ts` (`status: 'partial'`).
  - `public/models/female/bonehub-skeleton.glb` (44.82 MB, 135 meshes, 1,955,540 tris, height `1.717 m`, `y: 0.005..1.722`): CT-derived Visible Human Female skeleton replacing the legacy proxy `skeleton` group.

## 2. Fixes Applied
1. `useAppStore.ts`: `setProfileSex(sex)` now clears `activeAssessmentId` so explicit Male/Female selection immediately drives `effectiveSex` across all pages; `clearActiveAssessment()` restores `selectedModelId` from `profile.sex`.
2. `AnatomicalReferenceSelector.tsx` & `AnatomySidebar.tsx`: now read `effectiveSex` (`activeAssessment?.sex ?? profile.sex`) so the selector and attribution badge always match the rendered 3D model.
3. `ZAnatomyBody.tsx`: clears `selectedOrganMesh` and `isolateOrgan` when `effectiveSex` changes, keys `'female'` vs `'male'` model roots, and wraps each in `<Suspense>` with a visible loading overlay (`Loading Female/Male Reference Anatomy...`).
4. `OpenAnatomyFemaleBody.tsx`: added `REPRODUCTIVE_RX` handling for `activeLayerPreset === 'reproductive'`.
5. `anatomyModelRegistry.ts`: documented exact asset identities and the female muscle limitation honestly.
