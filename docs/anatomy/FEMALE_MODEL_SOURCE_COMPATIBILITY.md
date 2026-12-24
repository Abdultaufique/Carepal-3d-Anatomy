# Female Model Source Compatibility

1. **`public/models/female/anatomy-female.glb`** (Open Anatomy 3D, CC BY 4.0):
   - Single-source, single-root standing A-pose female anatomy containing `skin`, `skeleton` (28 nodes), `muscles`, `organs` (including `uterus`, `ovary_l`, `ovary_r`, `fallopian_tubes`, `vagina`, `breast_l`, `breast_r`), `vessels`, and `nerves`.
   - **Compatible** across all systems because all layers share one coordinate frame and standing A-pose.
2. **`public/models/female/bonehub-skeleton.glb`** (BoneHub Visible Human Female CT `02_Female`, CC BY 4.0):
   - High-detail clinical CT segmentation (`135` bones, `1,955,540` triangles) in supine CT pose (feet together/plantarflexed, knees inward, no humeri/radii/ulnae/scapulae).
   - **Incompatible** with `anatomy-female.glb`'s standing A-pose skin; therefore kept as an **independent Skeleton Only reference** (Option B) rather than distorting CT geometry.
