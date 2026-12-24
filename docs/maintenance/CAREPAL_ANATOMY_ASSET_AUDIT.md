# CarePal Anatomy Asset Audit

## Active Runtime 3D Assets (`public/models/`)
- **Male / Shared Systems**: `skin.glb`, `skeleton.glb`, `muscles.glb`, `organs.glb`, `vessels.glb`, `nervous.glb`, `arm_right.glb`, `mouth_throat.glb`, `ear.glb`, `repro_male.glb`, `systems.json`, `rig_meta.json`, `pinch_pose.json`, `meta.json`.
- **Female Systems (`public/models/female/`)**: `skin.glb`, `skeleton.glb`, `organs.glb`, `vessels.glb`, `nervous.glb`, `ligaments.glb`, `anatomy-female.glb`, `bonehub-skeleton.glb`, `bonehub_manifest.json`.
- **Standalone Organs (`public/models/organs/`)**: 11 `organ_*.glb` files + `organs_meta.json`.
- **Treatment Props (`public/models/props/`)**: 8 `prop_*.glb` files.

## Verified Mesh Registry Alignment
- `src/anatomy/AnatomyAssetRegistry.ts` maps bones, teeth (`Lower first molar tooth.l/r`, etc.), lungs, heart, kidneys, stomach, liver, and brain directly to verified node names in `public/models/systems.json`.
- Missing sub-assets (e.g., detailed enamel/dentin/pulp cross-section, orthopedic implant/cast overlays) are honestly marked `available: false` and reported in the UI.
- `public/models/female_sources/` (~150 raw `.stl` and intermediate `.glb` files) is preserved as Category B pending user confirmation.
