# Female Anatomy Quality Audit (`FEMALE_ANATOMY_QUALITY_AUDIT.md`)

- **Source**: Open Anatomy 3D (`public/models/female/anatomy-female.glb`, `CC BY 4.0`), `8,134,732` bytes:
  - Total: `133` named meshes, `1,056,771` vertices, `1,168,999` triangles across 6 groups (`skin`, `skeleton` 28, `muscles` 41, `organs` 39, `vessels` 22, `nerves` 2).
- **Identified Gaps**: `0` embedded GLB materials/textures (`mats: 0, tex: 0`) and `OpenAnatomyFemaleBody.tsx` previously lacked `AdiposeFatLayer` and procedural micro-surface PBR maps.
