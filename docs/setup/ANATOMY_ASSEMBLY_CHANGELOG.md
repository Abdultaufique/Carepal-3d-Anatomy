# CarePal 3D — Anatomy Assembly Changelog

## 2026-12-21
- **Audit (`ANATOMY_ASSEMBLY_AUDIT.md`)**: Recorded exact binary GLB mesh counts, triangle counts, bounding boxes, node transform checks, and coordinate alignment across all 10 body systems.
- **Machine-Readable Manifest (`public/models/assembly_manifest.json`)**: Generated validated per-system Y-up coordinate, mesh count, triangle count, bounding-box, and laterality manifest from the actual GLBs.
- **Blender Validation (`blender/validate_assembly.py`)**: Added reproducible validation checking GLB mesh counts and zero non-identity root/mesh transforms against `assembly_manifest.json`.
- **Heart Coronary Heartbeat Sync (`src/scene/ZAnatomyBody.tsx`)**: Synchronized `HeartCoronaryOverlay` (`organ_heart.glb` 14 coronary/great-vessel meshes) with `HEART_MESHES` systolic/diastolic BPM pulsing so coronary vessels stay locked to the myocardium.
- **Honest Limitations**: No `.blend` source file, Blender binary, external network access, or live Chrome DevTools connection is available in this sandbox, so no GLBs were re-exported from Blender and `skin.glb`'s `4.9 cm` skull crown truncation remains documented in `ANATOMY_ASSEMBLY_AUDIT.md`.
