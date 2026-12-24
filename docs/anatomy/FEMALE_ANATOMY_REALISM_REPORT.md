# Female Anatomy Realism Report (`FEMALE_ANATOMY_REALISM_REPORT.md`)

- **Integrated Asset**: `public/models/female/anatomy-female.glb` from `MervinR07/open-anatomy-3d` (`CC BY 4.0`, `8,134,732` bytes, `133` meshes, `1,056,771` vertices, `1,168,999` triangles).
- **Meshopt & Quantization**: Loaded with `useGLTF(url, '/draco/', true)` (`useMeshopt = true`) to decode `EXT_meshopt_compression` + `KHR_mesh_quantization`.
- **Renderer (`src/scene/OpenAnatomyFemaleBody.tsx`)**:
  - **Skin**: Warm `#DFB497` `MeshPhysicalMaterial` with `roughness: 0.52`, `sheen: 0.42`, `sheenColor: '#FAD2BD'`, and vertex-shader body morphing.
  - **Muscles (41 meshes)**: `enhanceMuscleTendonColors` tendon-to-belly vertex coloring + `clearcoat: 0.16`, `roughness: 0.40`.
  - **Skeleton (28 meshes)**: Natural bone ivory `#DDD4C1` (`teeth` `#F5F2EA`), `roughness: 0.58`.
  - **Organs (39 meshes)**: Per-organ anatomical colors (`resolveAnatomicalColor`) + `clearcoat: 0.18`, `roughness: 0.34`, including `uterus`, `ovary_l`, `ovary_r`, `fallopian_tubes`, `vagina`, `breast_l`, `breast_r`, `bladder`, `kidney_l/r`, `heart`, `lung_l/r`.
  - **Vessels (22 meshes)** & **Nerves (2 meshes)**: Distinct artery (`#B8292F`), vein (`#2D58A8`), pulmonary (`#8B3A62`), and nerve (`#D8B24C`) materials.
- **Animations & Selection**: Real-time heartbeat on `heart`, breathing on `lung_l`/`lung_r`, and click-to-select across all female organs in `VERIFIED_INTERNAL_ORGAN_SET`.
