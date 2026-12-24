# Changelog

## 2026-12-21 — 3D Anatomy Engine Repair & Medical Visualization Upgrade
- **Audit**: Added `PROJECT_HEALTH_AUDIT.md` with binary GLB inspection metrics (mesh counts, triangles, bounding boxes, rig pivots) and root-cause analysis.
- **Bilateral Arm & Jaw Restoration**: Automatically mounted `arm_right.glb` sub-meshes (bones, muscles, arteries, veins, nerves) in rest pose whenever corresponding body systems are active, and included `Mandible`/teeth from `mouth_throat.glb` in skeletal/full views.
- **12-Layer System + Head & Neck Detail**: Expanded `AnatomyLayerToolbar` and `useExplorerStore` to 13 presets (`External Body`, `Internal Organs`, `Muscles Only`, `Skeleton Only`, `Arteries Only`, `Veins Only`, `Nervous System`, `Respiratory`, `Digestive`, `Urinary`, `Reproductive`, `Full Anatomy`, `Head & Neck Detail`) across Body 3D, Insights, Cases, and Treat.
- **Heart Focus Mode & Baseline Transforms**: Added `ensureBaselineTransforms` / `restoreBaselineTransforms` in `meshNames.ts`; Heart Rate focus isolates the 4 heart chambers, fades unrelated systems, and pumps synchronously with BPM.
- **Single-Vital Focus (`selectedVitalKey`)**: Added `selectedVitalKey` in `useAppStore.ts` and `computeMeshEffects()` so Insights focuses only on the active vital.
- **Removed Unwanted Oxygen Particle Flow**: Removed circulating arterial/venous dot trails from `PhysiologyParticles.tsx` while keeping oral-tablet props in `TreatScene.tsx` and hearing rings for Hearing dB.
- **Material & Proportion Fixes**: Preserved multi-material arrays and vertex colours in `ZAnatomyBody.tsx`, removed screen-space banding shader, removed BMI/height organ stretching in `AnatomyCanvas.tsx`, and removed all Cutaway/clipping-plane controls.
- **Blender Pipeline**: Unified `blender/build_body.py` and `blender/export.py` into one authoritative Z-Anatomy Draco GLB pipeline.
- **Documentation & Tests**: Reconciled `README.md` with Z-Anatomy architecture and expanded unit tests in `meshNames.test.ts` and `useBodyEffects.test.ts`.
