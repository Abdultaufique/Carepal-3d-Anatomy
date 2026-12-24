# CarePal 3D — Patient Body Synchronization Audit

## 1. Bilateral Vascular & Arm Rig Audit
- **Why right-side veins appeared missing**: `vessels.glb` has `0` right subclavian/axillary/brachial `.r` meshes because all 362 right upper-limb meshes (bones, muscles, arteries, 52 right-arm veins, nerves) were split into `arm_right.glb`. In `ZAnatomyBody.tsx`, `classifyArmRightMesh()` previously omitted `network` (`Dorsal venous network of hand.r`), and `vessels` opacity in subtle mode was `0.26`. Both were fixed (`0.72` opacity when `vessels` is ON, `network` classified as `'vessel'`).
- **Rig Attachment**: Binary GLB inspection confirmed `arm_right.glb` has a single scene root (`PIVOT_Shoulder_R` at `[-0.197, 1.380, -0.027]`) containing all 18 `PIVOT_*` nodes (`PIVOT_Shoulder_R > PIVOT_Elbow_R > PIVOT_Wrist_R > 15 finger pivots`), so right-arm bones, muscles, arteries, and veins rotate as one connected hierarchy.

## 2. Jaw & Face Preservation Audit
- **Root Cause**: `ZAnatomyBody.tsx` previously applied `activeLayerPreset` sub-filters (`respiratory` / `digestive`) even when `forceFullBody` or `internalFocus` was active in `TreatScene` / `CasesPage`, which could hide `Mandible` and unrelated organs if a preset had been selected on `Body3DPage`.
- **Fix**: `activeLayerPreset` sub-filtering is now bypassed whenever `forceFullBody || internalFocus` is active, keeping `Mandible`, teeth, and skull visible across all treatment and case stages.

## 3. Stomach Inspector Fix
- **Root Cause**: `public/models/organs/organ_stomach.glb` contains 3 meshes (`Duodenum.001`, `Oesophagus`, `Stomach.001`). Previously `detailFilter: 'all'` rendered the entire 25 cm thoracic `Oesophagus` above the stomach in `OrganDetailViewer`.
- **Fix**: Added `detailFilter: 'stomach_only'` (and `'liver_only'`) in `organGroups.ts` + `OrganDetailViewer.tsx` so Stomach inspection shows `Stomach.001` cleanly centered without an elongated oesophagus tube.

## 4. Global Patient Profile Synchronization (`useAppStore.ts`)
- **Single Source of Truth**: `useAppStore.ts` persists `profile: { name, age, sex, heightCm, weightKg, bodyFatPct, allergies, conditions }` to `carepal-3d-storage-v1`.
- **UI Synchronization**: Added **Height (cm)** input to `SettingsPage.tsx` alongside Sex, Age, and Weight, and wired `sex • age • heightCm • weightKg` into `TopDisclaimerBar.tsx` (displayed globally across Home, Body 3D, Organs, Treat, Cases, Insights, and Settings).
- **Geometry vs. Metadata**:
  - `sex === 'female'` hides male-only `repro_male.glb` (with an honest partial-coverage notice because no female pelvic GLB is bundled offline).
  - `age`, `heightCm`, and `weightKg` update globally as profile metadata and health calculations (e.g., BMI in `InsightsPage`) **without** arbitrarily stretching or deforming internal organs, bones, or vessels.
