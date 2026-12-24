# CarePal Parametric Avatar Implementation (`PARAMETRIC_AVATAR_IMPLEMENTATION.md`)

## 1. Architecture Separation
- **External Patient Avatar (`nurseMode="external"`, default in Nurse Assessment)**: Renders `skin.glb` (`shell_src.001`) at opaque `skinOpacity = 1.0` with warm skin `MeshPhysicalMaterial`, hiding exposed skeleton, muscles, and organs.
- **Internal Anatomical Atlas (`internal`, `muscles`, `skeleton`)**: Shares the exact same Y-up 1.70 m coordinate space and `assemblyScale` root transform (`src/scene/ZAnatomyBody.tsx`), while `internal` keeps `skin` at `0.26` translucency so external body contours remain visible around the internal organs.

## 2. Source Asset & Licence Evaluation
- **Active External Body Asset**: `public/models/skin.glb` (`shell_src.001`, derived from Z-Anatomy, CC BY-SA 4.0).
- **Offline Workspace Note**: No external SMPL-family or MPFB2/MakeHuman high-poly GLB was available in this offline environment (and SMPL requires a separate commercial license). Therefore, `skin.glb` is augmented at runtime with 3 regional Three.js morph targets (`abdomen_waist`, `hips_thighs`, `chest_arms`) in `src/utils/skinWeightMorph.ts`.
- **Limitation**: `skin.glb` has 6,414 vertices without sculpted facial features or separated fingers; replacing `skin.glb` with a licensed high-resolution parametric GLB is recommended when external assets are added.

## 3. Parameters & Registration
- **Height**: Uniform `assemblyScale = clamp(heightCm / 170, 0.72, 1.25)` across the entire assembly root.
- **Weight & Optional Circumferences**: `computeRegionalMorphInfluences` drives `[abdomen_waist, hips_thighs, chest_arms]` from BMI baseline or optional validated `waistCm`, `hipCm`, and `chestCm` inputs (never invented when `null`).
- **Age**: Displayed in the left `AGE` annotation and used for age-appropriate vital reference ranges without inventing facial/organ aging.
