# Anatomy Model Switching Report

## 1. Central Registry & State Flow
- **Single Registry:** `src/data/anatomyModelRegistry.ts` (`ANATOMY_MODEL_REGISTRY['male-adult']` and `['female-adult']`).
- **Effective Sex Resolution:** `anatomicalSex ?? activeAssessment?.sex ?? profile.sex` in `AnatomyCanvas.tsx`, `ZAnatomyBody.tsx`, and `OrganDetailViewer.tsx`.
- **Global Profile Switching:** `useAppStore.setProfileSex(sex)` updates `profile.sex`, updates `selectedModelId`, and clears `activeAssessmentId` so switching Male ↔ Female from Body 3D (`AnatomicalReferenceSelector`), Settings, or Insights immediately switches the active 3D model everywhere.
- **Assessment Persistence & Switching:** Selecting or saving a patient assessment in Nurse Assessment or Patient Records sets `activeAssessmentId` and `selectedModelId`, restoring that patient's `anatomical_reference` (`male` or `female`) across Home, Body 3D, Insights, Cases, Treat, and OrganDetailViewer.

## 2. Switching Lifecycle
1. Previous sex model subtree (`key="male"` or `key="female"`) unmounts immediately on `effectiveSex` change.
2. Stale `selectedOrganMesh` and `isolateOrgan` are cleared in `useExplorerStore`.
3. `<Suspense>` displays `"Loading Female Reference Anatomy..."` / `"Loading Male Reference Anatomy..."` until the new GLBs resolve.
4. `AnatomyCanvas` passes `fitDependency={`${effectiveSex}-${fitDependency ?? ''}`}` to `SharedCameraRig` while preserving OrbitControls.
5. `OrganDetailViewer` resolves `modelSpec.systems[sysId]?.url` so female bones load from `/models/female/bonehub-skeleton.glb` and female organs/vessels/muscles load from `/models/female/anatomy-female.glb`.

## 3. Verification
- `npm run build`, `npm run lint`, and `npm test` executed after final edits (see command output).
- **Browser Screenshot Limitation:** Chrome DevTools (`DevToolsActivePort`) is unavailable in this environment, so live browser screenshot capture of the 6 same-condition views (Male/Female × External/Skeleton/Internal) could not be performed in this session.
