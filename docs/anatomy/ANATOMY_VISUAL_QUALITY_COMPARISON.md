# Anatomy Visual Quality Comparison (`ANATOMY_VISUAL_QUALITY_COMPARISON.md`)

- **Shared Rendering Pipeline**: Both `ZAnatomyBody.tsx` (Male) and `OpenAnatomyFemaleBody.tsx` (Female) now run inside the same `AnatomyCanvas.tsx` studio lighting, `ACESFilmic` tone mapping, `SharedCameraRig`, `proceduralPbrMaps.ts`, `enhanceMuscleTendonColors`, `bodyMorphShader`, and `AdiposeFatLayer`.
- **Anatomical Completeness**:
  - Male: Z-Anatomy (`CC BY-SA 4.0`), ~5.26M tris across separate system GLBs.
  - Female: Open Anatomy 3D (`CC BY 4.0`), ~1.17M tris across 133 meshes (all 6 systems + female reproductive anatomy; regional grouping on hands/feet/forearms; no separate cochlea GLB).
- **Build, Lint, Test & Browser Status**: `npm run build`, `npm run lint`, and `npm test` pass (`21` test files, `71` tests). Live browser screenshots could not be captured in this environment because Chrome DevTools (`DevToolsActivePort`) was unavailable.
