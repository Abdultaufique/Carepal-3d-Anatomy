# Anatomical Mesh Mapping Report

## Root Cause Found in Previous Implementation
1. `ZSystemMeshLayer` in `src/scene/ZAnatomyBody.tsx` did not apply `override.opacity` or fade non-target meshes when `meshOverrides` was active.
2. Earlier mapping used non-existent node names (`Radius.r`, `Upper_teeth`, `Lower_teeth`) instead of actual Z-Anatomy GLB node names verified in `public/models/systems.json` (`FORE__Radius.r`, `Radius.l`, `Lower first molar tooth.l`, `Lower first molar tooth.r`, `Superior lobe of right lung`, `Middle lobe of right lung`, `Inferior lobe of right lung`).

## Implemented Solution
- `src/anatomy/AnatomyAssetRegistry.ts`: Maps canonical concepts (`radius_left`, `radius_right`, `tooth_36`, `tooth_46`, `lung_right`, `lung_left`, etc.) to exact verified GLB node names.
- `src/anatomy/ClinicalFindingMapper.ts`: Enforces alias + laterality + body-region rules and flags ambiguous laterality or missing assets honestly (`"Detailed 3D anatomy asset not available."`).
