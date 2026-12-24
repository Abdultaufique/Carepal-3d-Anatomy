# Female vs. Male Model Quality Audit (`FEMALE_VS_MALE_MODEL_QUALITY_AUDIT.md`)

## 1. Why the Previous Female Model (Marrow `.lo` GLBs) Looked Less Detailed
| Metric | Previous Female (Marrow `.lo`) | Male Reference (Z-Anatomy) | New Female (`Open Anatomy 3D`) |
|---|---|---|---|
| Skin | `1` mesh, `59,998` tris, 1 flat brown mat | `1` mesh, `36,412` tris | `skin`, full female proportions + face/hands/feet |
| Skeleton | `21` meshes, `80,017` tris (missing skull/ribs/hands/feet) | `241` meshes, `627,310` tris | `28` meshes (skull, teeth, mandible, ribs, hands, feet, female pelvis) |
| Muscles | **0 meshes (Missing)** | `439` meshes, `1,213,714` tris | `41` meshes (pectorals, deltoids, arms, forearms, hands, gluteals, legs, feet) |
| Organs | `32` meshes, `87,611` tris, 1 shared mat | `69` meshes, `367,363` tris, `28` mats | `39` meshes including `uterus`, `ovary_l/r`, `fallopian_tubes`, `vagina`, `breast_l/r` |
| Vessels | `28` meshes, `69,626` tris, 1 shared mat | `622` meshes, `1,675,969` tris | `22` meshes (arteries, veins, coronary, pulmonary, carotids, limbs) |
| Nervous | `37` meshes, `66,014` tris | `545` meshes, `1,343,860` tris | `2` meshes (`spinal_cord`, `cranial_nerves`) |
| Total Triangles | `~374k` tris | `~5.26M` tris | **`1,168,999` tris (`133` meshes, `1,056,771` verts)** |

The previous Marrow `.lo` female pack looked cartoonish and incomplete because it lacked a skull/ribcage/hands/feet in the skeleton, lacked all muscles, and used 1 uniform flat material per GLB. Replacing it with `Open Anatomy 3D` (`anatomy-female.glb`, `1.17M` tris, `133` meshes) resolves all 6 systems with dedicated per-structure PBR materials.
