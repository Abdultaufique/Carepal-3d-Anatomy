# Female Skeleton Visual Comparison

| Aspect | Previous (`anatomy-female.glb` `skeleton` group) | New (`bonehub-skeleton.glb`) |
| --- | --- | --- |
| **Source** | Simplified Open Anatomy 3D proxy skeleton | BoneHub Visible Human Female CT segmentation (`02_Female`, CC BY 4.0) |
| **Mesh Granularity** | Low-detail grouped skeletal proxy | 135 individually named anatomical bone meshes |
| **Geometric Fidelity** | Simplified silhouette | 1,955,540 triangles derived from clinical CT scans (59y, 157 cm donor) |
| **Coordinate & Pivot** | Shared root mesh | Rigid mm -> m Y-up transform with per-bone centered pivots |
| **Per-Bone Selection** | Coarse / limited | Individual bone raycasting, hover/selection highlight, and standalone 3D inspection in `OrganDetailViewer` |
| **Visual Verification Note** | — | Build/lint/tests verified; live browser screenshot capture skipped due to unavailable Chrome DevTools (`DevToolsActivePort`). |
