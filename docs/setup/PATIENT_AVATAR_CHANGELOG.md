# CarePal Patient Avatar Scaling Changelog (`PATIENT_AVATAR_CHANGELOG.md`)

## Modified Files
1. **[src/scene/ZAnatomyBody.tsx](src/scene/ZAnatomyBody.tsx)**:
   - Removed the skin-only `externalScale` wrapper that caused the detached ghost silhouette.
   - Added a single shared uniform `assemblyScale` root transform (`<group scale={resolvedScale}>`) wrapping all anatomical systems together so skin, skeleton, muscles, organs, vessels, arms, and jaw stay 100% aligned.
   - Automatically derives `resolvedScale` from the active patient assessment's `heightCm` (or `1.0` when none is active).
2. **[src/pages/NurseAssessmentPage.tsx](src/pages/NurseAssessmentPage.tsx)**:
   - Added the 3-card horizontal **AGE | HEIGHT | WEIGHT** header strip directly above the central 3D viewer (`grid-cols-3 gap-2`), updating live as inputs or active assessments change.
   - Removed the small 2-line overlay badge from inside the 3D canvas.
   - Passed `assemblyScale={avatarScale.heightScale}` and `fitDependency` so `SharedCameraRig` recalculates the bounding box and reframes the full body after every height change.
3. **[src/stores/useAppStore.ts](src/stores/useAppStore.ts)** & **[src/utils/assessmentEvaluator.test.ts](src/utils/assessmentEvaluator.test.ts)**:
   - Kept active assessment height/weight/age synchronized across pages without overwriting the user's account `profile`.

## Verification
- `npm run build`, `npm run lint` (0 warnings, 0 errors), and `npm test` (15 test files, 53 tests passed).
- Browser screenshot verification was not performed in this environment because Chrome DevTools (`DevToolsActivePort`) was unavailable.
