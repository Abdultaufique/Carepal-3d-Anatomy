# Female Model Loading Report (`FEMALE_MODEL_LOADING_REPORT.md`)

## 1. Root Cause of Blank Female Viewer & Fixes Applied
1. **Previously `female-adult` had `completeness: 'missing'`** and `ZAnatomyBody` returned `null` while `AnatomyCanvas` showed a blocking `"Female 3D Anatomy Assets Not Installed"` overlay.
2. **Marrow GLB Compression (`EXT_meshopt_compression` + `KHR_mesh_quantization`)**:
   - Enabled `useMeshopt = true` in `useGLTF(url, '/draco/', true)` inside `src/scene/ZAnatomyBody.tsx` so Three.js `GLTFLoader` decodes Marrow's meshopt-compressed GLBs.
   - Skipped `recenterPivots(clone)` for `/models/female/*.glb` because Marrow nodes already store per-part `translation` and `scale` in Y-up meters (`~1.70 m` height).
3. **Central Registry (`src/data/anatomyModelRegistry.ts`, `src/data/models.json`)**:
   - Updated `female-adult` to `completeness: 'partial'` with verified URLs for `skin`, `skeleton`, `organs` (including female reproductive structures), `vessels`, and `nervous`, while keeping `muscles` and `repro_male` as `null` (no male fallback).
   - Keyed `<ZSystemMeshLayer key={`${sys.id}-${resolvedUrl}`} />` so Male ↔ Female switching cleanly unmounts and remounts system groups.
4. **Organ Pickability & Palette (`src/data/anatomyRegistry.ts`, `src/data/anatomyPalette.ts`)**:
   - Added Marrow female organ names (`uterus@f`, `cervix@f`, `vagina@f`, `ovary.l@f`, `ovary.r@f`, `uterine-tube.l@f`, `uterine-tube.r@f`, `breast.l@f`, `breast.r@f`, `mammary-gland.l@f`, `mammary-gland.r@f`, `kidney.l/r@f`, `liver@f`, `lungs@f`, `urinary-bladder@f`, etc.) to `VERIFIED_INTERNAL_ORGAN_SET` and `resolveAnatomicalColor`.
