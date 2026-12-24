# Clinical 3D Focus Verification Report

## Bounding-Box Camera Focus & Material Isolation
- `src/anatomy/ClinicalAnatomyFocusController.ts` traverses the active `THREE.Group` scene (`bodyRootRef`), matches canonical mesh names via `canon()`, computes the real world `THREE.Box3`, and returns framed camera coordinates for `flyTo(...)`.
- `src/scene/ZAnatomyBody.tsx` now applies `override.opacity` (target `1.0` with `transparent: false`, `depthWrite: true`), supporting context (`0.22`), and `clinicalFocusActive` fading (`0.08`) on non-target meshes without mutating shared base geometry.
- **Full Body Reset** clears focus and restores original camera framing and opacities.
