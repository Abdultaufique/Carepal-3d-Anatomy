# CarePal Weight Morph Audit (`WEIGHT_MORPH_AUDIT.md`)

## 1. Root Cause of Static Body Shape When Weight Changed
- `public/models/skin.glb` (`shell_src.001`, 6,414 vertices) was exported with `has morph targets: false` (no `targets` array in the glTF primitive).
- After Task 32 removed the non-uniform skin-only scale wrapper to fix the ghost silhouette, `NurseAssessmentPage` computed `avatarScale.girthScale` / `derivedBmi` numerically, but **no vertex deformation or morph target** existed on `skin.glb` to alter external body geometry when weight changed.

## 2. Implemented Solution
- Created `src/utils/skinWeightMorph.ts`:
  - `buildSkinWeightMorphTarget(geometry)`: Generates an anatomically regionalized `weight_envelope` `morphAttributes.position` target on the cloned `skin.glb` `BufferGeometry`:
    - Abdomen/Waist (`0.86..1.24 m`), Pelvis/Hips/Gluteals (`0.74..0.98 m`), Chest (`1.14..1.40 m`), Thighs (`0.48..0.82 m`), Upper Arms (`1.06..1.36 m`).
    - Zero displacement on Head/Face (`y > 1.44 m`), Hands, and Feet (`y < 0.14 m`), and zero deformation on internal organs, skeleton, muscles, or vessels.
  - `computeWeightMorphInfluence(heightCm, weightKg)`: Smoothly maps BMI to `[-0.35, +1.0]`, lerped in `useFrame` on `mesh.morphTargetInfluences[0]`.
