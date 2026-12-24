# BoneHub Female Skeleton Integration Report

## 1. Asset & Pipeline Changes
- **`scripts/download_bonehub_female_skeleton.py`**: Downloads the `02_Female` CT STL meshes from Hugging Face (`BoneHub/visible-human-3d-models`) into `public/models/female_sources/bonehub_02_female/`.
- **`blender/build_bonehub_female_skeleton.py`**: Blender assembly script for environments with Blender installed.
- **`scripts/build_bonehub_female_skeleton_glb.py`**: Python + NumPy binary GLB assembler (used because Blender CLI is not installed in this environment) that converts all STLs rigidly to Y-up meters, centers each bone pivot, maps anatomical bone names, and writes `public/models/female/bonehub-skeleton.glb` and `public/models/female/bonehub_manifest.json`.

## 2. Application Integration
- **`src/data/anatomyModelRegistry.ts`**: Updated `female-adult.systems.skeleton.url` to `'/models/female/bonehub-skeleton.glb'`.
- **`src/data/anatomyModelRegistry.test.ts`**: Updated unit test expectation to `'/models/female/bonehub-skeleton.glb'`.
- **`src/scene/OpenAnatomyFemaleBody.tsx`**:
  - Hidden the legacy `skeleton` child group inside `anatomy-female.glb`.
  - Added `<BoneHubFemaleSkeleton />` loading `/models/female/bonehub-skeleton.glb` via `useGLTF` with `getProceduralPbrMaps('bone')`, shared height scaling (`resolvedScale`), layer visibility (`nurseMode`, `systemsVisible.skeleton`, `internalFocus`, `forceFullBody`, `activityFocus`), X-ray/wireframe/isolate modes, emissive hover/selection/treatment highlighting, and click-to-select (`selectOrganMesh(m.name, 'skeleton')`).
- **`src/components/anatomy/OrganDetailViewer.tsx`**: Updated `sysUrl` for female anatomy to resolve `modelSpec.systems[sysId]?.url` so clicking any female bone loads `bonehub-skeleton.glb` in the standalone 3D inspector.

## 3. Verification Status
- `npm run build`, `npm run lint`, and `npm test` executed and verified after the final edits.
- **Browser Screenshot Limitation:** Chrome DevTools (`DevToolsActivePort`) is unavailable in this environment, so live browser screenshot capture was not possible in this session.
