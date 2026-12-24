# CarePal Weight Morph Verification (`WEIGHT_MORPH_VERIFICATION.md`)

## 1. Source Model & Morph Target Details
- **Source Model**: `public/models/skin.glb` (`shell_src.001`, 6,414 vertices, 12,752 triangles).
- **Morph Target Created**: `weight_envelope` (`geometry.morphAttributes.position[0]`), driven by `mesh.morphTargetInfluences[0]` in `src/scene/ZAnatomyBody.tsx`.
- **Internal Anatomy Alignment**: `organs.glb`, `skeleton.glb`, `vessels.glb`, `muscles.glb`, `arm_right.glb`, and `mouth_throat.glb` are **not** morphed, preserving exact organ and skeletal alignment.

## 2. Tested Weight Profiles (Constant: 55y, 170 cm, Male)
Verified via `src/utils/skinWeightMorph.test.ts`:
- **60 kg** (BMI 20.8): influence `-0.108` (lighter external silhouette)
- **75 kg** (BMI 26.0): influence `+0.173` (moderate broader waist/hip/thigh contour)
- **106 kg** (BMI 36.7): influence `+0.709` (visibly broader abdominal, hip, thigh, and upper-arm contour)
- **130 kg** (BMI 45.0): influence `+1.000` (maximum supported external contour)
- Verified head/face (`y = 1.55 m`) and foot (`y = 0.05 m`) vertex displacement = `0.00000`.

## 3. Limitations & Verification Notes
- BMI/weight alone cannot determine exact fat distribution; the morphed `skin.glb` is explicitly labelled as an **Estimated External Reference Avatar**.
- `npm run build`, `npm run lint` (0 warnings, 0 errors), and `npm test` (16 test files, 56 tests passed) all succeeded.
- Browser screenshot capture could not run in this environment because Chrome DevTools (`DevToolsActivePort`) was unavailable.
