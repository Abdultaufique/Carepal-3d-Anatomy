# Female Assembly Repair Report

## Changes Implemented
1. **`src/scene/OpenAnatomyFemaleBody.tsx`**:
   - Restored `anatomy-female.glb`'s native 28-node `skeleton` group with `getProceduralPbrMaps('bone')` PBR materials so External, Internal, Muscles, Cases, Treat, and Nurse Assessment use one shared coordinate root.
   - Added `useBoneHubStandalone` switching: when in standalone **Skeleton Only** mode (`effectiveViewMode === 'skeleton'` with skin/organs/muscles off, or `nurseMode === 'skeleton'`), `anatomy-female.glb` is hidden and `<BoneHubFemaleSkeleton />` renders at its true undistorted CT coordinates (`scale={[1, 1, 1]}`, `position={[0, 0, 0]}`).
   - Added dev-only `FemaleLandmarkDiagnostics` (`import.meta.env.DEV` + `?diag=1`) rendering temporary colour-coded spheres for Skull, Shoulders, Hips, Knees, and Ankles (stripped from production builds).
2. **`src/components/anatomy/OrganDetailViewer.tsx`**:
   - Updated female skeleton inspection URL resolution so Open Anatomy integrated bones (`pelvis`, `femur_l`, `skull`, `humerus_l`, etc.) inspect from `/models/female/anatomy-female.glb` while BoneHub CT bones inspect from `/models/female/bonehub-skeleton.glb`.
3. **Male Model Preservation**:
   - Zero modifications to `public/models/*.glb` or male root transforms/geometry.
