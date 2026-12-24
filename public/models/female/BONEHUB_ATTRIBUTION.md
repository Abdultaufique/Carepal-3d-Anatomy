# BoneHub Visible Human Female 3D Bone Models — Attribution

- **Dataset:** BoneHub Visible Human 3D Bone Models (`visible_human_3d_models/CT/Mesh/02_Female/`)
- **Authors:** Seyed Hamidreza Alavi and Malte Asseln
- **Repository:** https://huggingface.co/datasets/BoneHub/visible-human-3d-models
- **Interactive Atlas:** https://bonehub.github.io/Educational-Atlas/
- **DOI:** https://doi.org/10.57967/hf/10464
- **Licence:** Creative Commons Attribution 4.0 International (CC BY 4.0)
- **Underlying Reference Data:** Visible Human Female CT segmentation dataset (59-year-old, 157 cm female reference donor), derived from the Visible Human Project / Andreassen et al. CT bone segmentations.

## Modifications Made for CarePal
- Downloaded 143 CT-derived STL files from `visible_human_3d_models/CT/Mesh/02_Female/` into `public/models/female_sources/bonehub_02_female/`.
- Rigidly converted coordinates from millimeters (Z-up, `-Y` anterior, `+X` patient-left) to CarePal's Y-up meters coordinate system (`X = (x - cx) * 0.001`, `Y = (z - z_min) * 0.001 + 0.005`, `Z = -(y - cy) * 0.001`, determinant `+1`), centering each bone's local pivot and storing its world offset in node `translation`.
- Assembled `public/models/female/bonehub-skeleton.glb` (135 individually named anatomical bone meshes, 1,955,540 triangles) with `public/models/female/bonehub_manifest.json`.
- Original `public/models/female/skeleton.glb` was preserved as `public/models/female/skeleton.backup.glb`.
