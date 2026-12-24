# CarePal Patient Avatar Verification (`PATIENT_AVATAR_VERIFICATION.md`)

## 1. Unified 3D Body Scaling & Crown-to-Sole Annotations
- **Unified Assembly Root (`src/scene/ZAnatomyBody.tsx`)**: All anatomical layers (`skin`, `skeleton`, `muscles`, `organs`, `vessels`, `arm_right`, `mouth_throat`, `ear`, `nervous`, `repro_male`) share `<group scale={resolvedScale}>`, preventing any detached ghost silhouette or misaligned organs.
- **Crown-to-Sole Height Guide (`src/scene/HeightMeasurementGuide.tsx`)**: Renders a 3D vertical measurement line beside the body from `0.02 * scale` to `1.70 * scale` with top/bottom ticks and a `HEIGHT: {heightCm} cm` badge above the head, hiding automatically in close-up views (`distance < 1.35`).
- **Side Annotations (`src/pages/NurseAssessmentPage.tsx`)**: Displays `AGE` on the left side of the 3D viewer and `WEIGHT` on the right side, plus the 3-card `AGE | HEIGHT | WEIGHT` header strip above the canvas.
- **Single Active Patient Context (`src/utils/patientContext.ts`)**: Exposes `useActivePatientContext()` so pages read from the active Nurse Assessment when selected without overwriting the user's account `profile`.

## 2. Honest Asset & Browser Verification Notes
- Static Z-Anatomy GLBs support uniform height scaling as an approximate reference-avatar adjustment; they do not contain parametric weight or age morph targets, so weight and age are displayed numerically without distorting geometry.
- `npm run build`, `npm run lint` (0 warnings, 0 errors), and `npm test` (15 test files, 54 tests) all passed.
- Live browser screenshot capture could not run in this environment because Chrome DevTools (`DevToolsActivePort`) was unavailable.
