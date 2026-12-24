# CarePal Body Weight Morph & Muscle Contour Verification (`BODY_WEIGHT_MORPH_VERIFICATION.md`)

## 1. Outer Skin Weight Morphing (`public/models/skin.glb`)
- **Source Mesh**: `shell_src.001` (`public/models/skin.glb`, 6,414 vertices, `0` authored glTF shape keys).
- **Morph Targets Attached at Runtime (`src/utils/skinWeightMorph.ts`, `src/scene/ZAnatomyBody.tsx`)**:
  - `[0] abdomen_waist`, `[1] hips_thighs`, `[2] chest_arms` (`geometry.morphTargetsRelative = true`, evaluated in world Y-up space via `worldOffset = mesh.position`).
  - Only `skin.glb` is morphed; skeleton, brain, heart, lungs, liver, stomach, kidneys, and intestines remain in their exact anatomical positions.
- **Weight-to-Morph Mapping (`170 cm`, `55 yrs`, `Male`, `External Body`)**:
  - **49 kg** (BMI `17.0`): `-0.350`
  - **75 kg** (BMI `26.0`): `+0.175`
  - **106 kg** (BMI `36.7`): `+0.710`
  - **134 kg** (BMI `46.4`): `+1.000`

## 2. Muscle Contours & Tendon Attachments (`public/models/muscles.glb` & `public/models/arm_right.glb`)
- **Source Geometry**: Uses the genuine Z-Anatomy individual muscle meshes (`439` meshes in `muscles.glb`, `362` meshes in `arm_right.glb`, including `Biceps brachii`, `Triceps brachii`, `Brachialis`, `Brachioradialis`, flexors/extensors, pectorals, deltoids, abdominals, and leg/calf muscles), while hiding outer `fascia|bursa|intermuscular septum` wrapping sleeves on `arm_right`.
- **Material & Tendon-to-Belly Separation (`src/utils/muscleContourEnhancer.ts`, `src/data/anatomyPalette.ts`, `src/scene/ZAnatomyBody.tsx`)**:
  - `enhanceMuscleTendonColors` generates a per-vertex `COLOR_0` gradient along each muscle's principal axis: rich crimson muscle belly with subtle longitudinal fiber variation, tapering into pale pearlescent tendon (`#DDD3C5`) at the origin and insertion attachment ends (shoulder, elbow, wrist, knee, ankle).
  - Increased per-muscle tonal separation (`±0.045` lightness shift) and `MeshPhysicalMaterial` (`roughness: 0.40`, `clearcoat: 0.16`, `clearcoatRoughness: 0.42`, `sheen: 0.25`, `vertexColors: true`) so adjacent muscles separate cleanly in `Muscles Only` mode.

## 3. Build, Lint, Test & Screenshot Status
- `npm run build` (`tsc -b && vite build`): passed.
- `npm run lint` (`oxlint src server`): 0 warnings, 0 errors across 109 files.
- `npm test` (`vitest run`): 17 test files, 59 tests passed (including `src/utils/skinWeightMorph.test.ts` and `src/utils/muscleContourEnhancer.test.ts`).
- **Screenshots**: Not captured in this environment because Chrome DevTools (`DevToolsActivePort`) was unavailable; visual inspection of the 4-weight External Body comparison and Muscles Only arm/forearm close-ups should be performed in Chrome.
