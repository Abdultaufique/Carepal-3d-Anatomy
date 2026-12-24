# Organ Inspector Verification (`ORGAN_INSPECTOR_VERIFICATION.md`)

- **Root Causes Fixed in `src/components/anatomy/OrganDetailViewer.tsx`**:
  1. Enabled `useMeshopt = true` (`useGLTF(url, '/draco/', true)`) so Meshopt-compressed Female GLBs decode cleanly.
  2. Added `effectiveSex`-aware URL resolution (`anatomy-female.glb` for Female, Male `detailPackUrl` / `Z_SYSTEMS` for Male) so Female organs (`heart`, `lung_r`, `lung_l`, `bronchi`, `larynx`, `uterus`, `ovary_l`, `ovary_r`, `fallopian_tubes`, `vagina`, `bladder`, `kidney_l`, `kidney_r`) no longer query non-existent Male mesh names.
  3. Added `larynx` (`mouth_throat.glb` for Male / `anatomy-female.glb` for Female) and `bronchi` to `src/data/organGroups.ts`.
  4. Added `finalKeep` fallback in `IsolatedOrganModel` so a dedicated organ pack never renders blank if `detailFilter` matches 0 sub-meshes.
  5. Separated **Bone Inspector** UI from **Organ Inspector** UI using `getBoneStructureInfo` and `normalizeStructureName`.
- **Browser Visual Status**: Build, lint, and unit tests pass; live Chrome screenshot verification could not run here because Chrome DevTools (`DevToolsActivePort`) was unavailable.
