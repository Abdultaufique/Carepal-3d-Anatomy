# CarePal Patient Avatar Scaling Audit (`PATIENT_AVATAR_SCALING_AUDIT.md`)

## 1. Exact Cause of the Ghost-Like Silhouette
In `src/scene/ZAnatomyBody.tsx` and `src/pages/NurseAssessmentPage.tsx`:
- `NurseAssessmentPage.tsx` passed `externalScale={[avatarScale.girthScale, avatarScale.heightScale, avatarScale.girthScale]}`.
- `ZAnatomyBody.tsx` wrapped **only** `sys.id === 'skin'` in `<group scale={externalScale}>`, while `skeleton`, `organs`, `vessels`, `muscles`, `arm_right`, and `mouth_throat` remained at `[1, 1, 1]`.
- At `heightCm = 207`, `heightScale = 207 / 170 = 1.218`, scaling the translucent `skin.glb` (`opacity: 0.14`) ~37 cm taller than the 1.70 m skeleton and organs. This produced a tall, dark, transparent ghost silhouette extending above and behind the internal anatomy.

## 2. Asset & Morph-Target Availability
- The Z-Anatomy GLBs (`public/models/*.glb`) are static meshes sharing one Y-up 1.70 m coordinate space.
- They do **not** contain validated parametric weight morph targets or age-specific geometric morph targets.
- Therefore:
  - **Height** is represented by **uniform scaling** (`heightScale = clamp(heightCm / 170, 0.72, 1.25)`) applied to **one shared anatomy root** (`<group scale={assemblyScale}>`) containing all systems (`skin`, `skeleton`, `muscles`, `organs`, `vessels`, `arm_right`, `mouth_throat`, `ear`, `nervous`, `repro_male`).
  - **Weight** is displayed numerically (kg & derived BMI) and does not apply non-uniform torso/organ distortion.
  - **Age** is displayed accurately in the profile header and used for age-appropriate vital reference ranges without inventing geometric aging.
