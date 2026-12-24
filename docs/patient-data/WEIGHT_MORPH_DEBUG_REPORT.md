# CarePal Weight Morph Debug Report (`WEIGHT_MORPH_DEBUG_REPORT.md`)

## 1. Source Model & Morph Target Inspection
- **Active External Skin Asset**: `public/models/skin.glb` (mesh `shell_src.001`, Z-Anatomy CC BY-SA 4.0).
- **Geometry Bounds & Vertex Count**: `6,414` vertices, `min = [-0.2985, 0.0154, -0.1241]`, `max = [0.2985, 1.6558, 0.1192]` (Y-up meters).
- **Authored glTF Morph Targets**: `0` (`targets: [0]`, `targetNames: undefined`). No Blender CLI (`blender`) is installed in this environment.
- **Runtime Morph Targets (`src/utils/skinWeightMorph.ts`)**: `buildSkinWeightMorphTarget(mesh.geometry, mesh.position)` attaches 3 relative `morphAttributes.position` targets (`geometry.morphTargetsRelative = true`):
  - `[0] abdomen_waist` (`y: 0.85..1.24`, `|x| < 0.205`, up to `+0.092 m` anterior / `+0.064 m` lateral at `influence = 1.0`)
  - `[1] hips_thighs` (pelvis/gluteal `y: 0.72..0.98` up to `+0.068 m`; thighs `y: 0.44..0.82` up to `+0.048 m`)
  - `[2] chest_arms` (chest `y: 1.14..1.40` up to `+0.046 m`; upper arms `y: 1.04..1.38`, `|x| >= 0.175` up to `+0.032 m`)
  - Head/neck (`y >= 1.43`), hands, and lower legs/feet (`y <= 0.43`) have `0.00000` delta.

## 2. Root Cause Fixed in This Task
- **Why the torso/hips/thighs previously did not deform**: In `src/scene/ZAnatomyBody.tsx`, `recenterPivots(clone)` translated `skin.glb`'s vertex positions by `-c` (`c.y ≈ +0.8355`), shifting `v.y` from `[0.015, 1.656]` to `[-0.82, +0.82]`. `buildSkinWeightMorphTarget(mesh.geometry)` previously ran *after* `recenterPivots` and checked `v.y` against un-centered world Y bounds (`0.48..1.40`), so the abdomen, waist, hips, and thighs received zero morph displacement.
- **Fix**: `buildSkinWeightMorphTarget(mesh.geometry, mesh.position)` now adds `worldOffset = mesh.position` when classifying vertex regions in world Y-up meters, and stores translation-invariant relative deltas with `geometry.morphTargetsRelative = true`.

## 3. Weight-to-Morph Mapping (`170 cm`, `55 yrs`, `Male`, `External Body`)
Using `computeWeightMorphInfluence(170, weightKg)` (BMI baseline `22.5`):
- **49 kg** (BMI `17.0`): `influence = -0.350` (contracts abdomen/waist/hips/thighs/chest inward)
- **75 kg** (BMI `26.0`): `influence = +0.175`
- **106 kg** (BMI `36.7`): `influence = +0.710`
- **153 kg** (BMI `52.9`): `influence = +1.000` (full regional expansion)

## 4. Circumference Validation Fix (`hipCm = 52`)
- Updated `validateAssessmentInput` (`src/utils/assessmentEvaluator.ts`) with age-aware adult ranges (`age >= 18`: `waistCm` `50–200`, `hipCm` `65–200`, `chestCm` `60–200`).
- An adult entry of `hipCm = 52` now triggers a validation warning (`"Hip (52 cm) is outside adult range (65–200 cm). Please verify."`) and is ignored by `appliedRegionalMorph` in `src/pages/NurseAssessmentPage.tsx` instead of silently shrinking the hips.

## 5. Verification & Remaining Limitations
- `npm run build` (`tsc -b && vite build`): passed.
- `npm run lint` (`oxlint src server`): 0 warnings, 0 errors across 107 files.
- `npm test` (`vitest run`): 16 test files passed, 58 tests passed (`src/utils/skinWeightMorph.test.ts` verifies `49/75/106/153 kg` influences, `hipCm = 52` rejection, and `worldOffset` post-`recenterPivots` relative morph deltas).
- **Mandatory 4-Weight Screenshot Comparison (Not Captured)**: Chrome DevTools (`DevToolsActivePort`) was unavailable in this environment, so live browser screenshots at `49 kg`, `75 kg`, `106 kg`, and `153 kg` could not be captured. Visual verification in a Chrome-enabled session is still required before declaring visual completion.
- **Asset Limitation & Replacement Recommendation**: `skin.glb` has 6,414 vertices with `0` authored shape keys and no sculpted facial features or separated fingers. For photorealistic patient avatars, replace `skin.glb` with a properly licensed parametric human body GLB (e.g., MPFB2/MakeHuman CC0 or commercially licensed SMPL-family export) containing authored glTF blendshapes.
