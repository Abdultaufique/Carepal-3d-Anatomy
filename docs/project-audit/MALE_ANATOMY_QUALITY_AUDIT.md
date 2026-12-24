# Male Anatomy Quality Audit (`MALE_ANATOMY_QUALITY_AUDIT.md`)

- **Source**: Z-Anatomy (`CC BY-SA 4.0`) across `public/models/*.glb`:
  - `skin.glb`: 1 mesh (`shell_src.001`), 18,228 verts, 36,412 tris, 0 embedded textures.
  - `skeleton.glb`: 241 meshes, 326,873 verts, 627,310 tris.
  - `muscles.glb`: 439 meshes, 607,535 verts, 1,213,714 tris (+ `arm_right.glb` 362 meshes).
  - `organs.glb`: 69 meshes, 199,613 verts, 367,363 tris.
  - `vessels.glb`: 622 meshes, 930,402 verts, 1,675,969 tris.
  - `nervous.glb`: 545 meshes, 730,912 verts, 1,343,860 tris.
  - `repro_male.glb`: 10 meshes, 4,022 verts, 8,003 tris.
- **Identified Gaps**: All GLBs had `0` embedded normal/roughness textures (`tex: 0`), making skin, muscles, and bone rely solely on vertex/base color without micro-surface relief.
