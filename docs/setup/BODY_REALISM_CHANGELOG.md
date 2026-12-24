# CarePal 3D Body Realism Changelog (`BODY_REALISM_CHANGELOG.md`)

## Modified Files & Improvements
1. **[src/data/anatomyPalette.ts](src/data/anatomyPalette.ts)**:
   - Updated `skin` base tone to natural warm skin (`#DFB497`).
   - Toned `isConnectiveTissueMesh` (`Linea alba`, aponeuroses, tendons) from stark `#e6dfd3` to natural fascial rose-tan (`#C8A79B`) to eliminate the harsh white vertical torso strip while preserving anatomical distinction.
   - Normalized `arm_right` and `muscles` region-based muscle colors (`#962D2A` range) so left and right arms match.
2. **[src/scene/ZAnatomyBody.tsx](src/scene/ZAnatomyBody.tsx)**:
   - Disabled `vertexColors` on `muscles`, `arm_right`, and `skin` so inconsistent baked vertex colors no longer cause mismatched arm colors or yellow-green leg patches.
   - Upgraded `skin` to `MeshPhysicalMaterial` with natural skin roughness (`0.56`), warm sheen (`#FAD2BD`) for soft subsurface-like wrap, and proper opaque rendering (`transparent: false`, `depthWrite: true`) when `skinOpacity >= 0.92` (`External Body` mode).
   - Upgraded `muscles` / `arm_right` muscle bellies to `MeshPhysicalMaterial` with subtle sheen (`0.22`) and `roughness: 0.48` for natural anatomical depth.
3. **[src/stores/useExplorerStore.ts](src/stores/useExplorerStore.ts)**:
   - Set `external` preset `skinOpacity` to `1.0` so `External Body` renders a solid opaque skin envelope without underlying muscle bleed-through.

## Verification
- `npm run build`, `npm run lint` (0 warnings, 0 errors), and `npm test` (15 test files, 53 tests passed).
- Live browser screenshot verification was not performed because Chrome DevTools (`DevToolsActivePort`) was unavailable in this environment.
- Source geometry limitation: `public/models/skin.glb` (35 KB) is a coarse Z-Anatomy envelope without sculpted facial features or separated fingers; full sculpted external skin requires a licensed high-resolution body GLB.
