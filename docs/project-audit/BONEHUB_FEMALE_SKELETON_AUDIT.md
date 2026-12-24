# BoneHub Female Skeleton Audit

## 1. Backup & Existing Asset State
- Existing `public/models/female/skeleton.glb` backed up to `public/models/female/skeleton.backup.glb`.
- Active female full-body asset `public/models/female/anatomy-female.glb` previously supplied a simplified `skeleton` child group.
- Male anatomy (`public/models/*.glb`) was left completely untouched.

## 2. Source Dataset Audit (`02_Female`)
- **Source:** `BoneHub/visible-human-3d-models` (`visible_human_3d_models/CT/Mesh/02_Female/`, CC BY 4.0).
- **Donor Reference:** 59-year-old, 157 cm female Visible Human CT subject.
- **Native Coordinate System:** Millimeters, Z-up, `-Y` anterior, `+X` patient-left.
- **Downloaded STLs:** Stored in `public/models/female_sources/bonehub_02_female/` (truncation verification passed with 0 size mismatches).

## 3. Assembled GLB Audit (`public/models/female/bonehub-skeleton.glb`)
- **File Size:** ~44.82 MB
- **Bone Nodes:** 135 individually named anatomical bone meshes (`bonehub_manifest.json`)
- **Total Triangles:** 1,955,540
- **Coordinate Transform:** Rigid mm -> m Y-up (`X = (x - cx) * 0.001`, `Y = (z - z_min) * 0.001 + 0.005`, `Z = -(y - cy) * 0.001`, `det = +1`)
- **Pivot & Selection:** Each bone's vertices are centered around its local bounding-box center with its world position stored in the GLTF node `translation`, enabling accurate per-bone raycasting, highlighting, and standalone inspection in `OrganDetailViewer`.
