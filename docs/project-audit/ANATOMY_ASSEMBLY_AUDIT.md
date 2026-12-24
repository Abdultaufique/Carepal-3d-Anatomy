# CarePal 3D — Anatomy Assembly Audit

## 1. Common Anatomical Coordinate System (Verified from GLB Binary Headers)
All 10 body GLB systems in `public/models/` share **one common Y-up metric coordinate system**:
- **Up Axis**: `+Y` (`0.003 m` soles of feet to `1.705 m` crown of skull)
- **Forward Axis**: `+Z`
- **Patient Right / Left**: `-X` (right, to `-0.335 m`) / `+X` (left, to `+0.335 m`)
- **Midline**: `X = 0.0`
- **Node Transforms**: `skeleton`, `muscles`, `organs`, `vessels`, `nervous`, `ear`, `mouth_throat`, `repro_male`, and `skin` all have `0` non-identity node transforms. `arm_right.glb` uses 18 `PIVOT_*` hierarchy nodes whose rest world positions align identically to the `-X` shoulder (`[-0.197, 1.380, -0.027]`).

## 2. Per-System Measured Inventory
| System ID | Meshes | Triangles | BBox Min (m) | BBox Max (m) | Laterality / Coverage |
|---|---:|---:|---|---|---|
| `organs` | 69 | 367,363 | `[-0.131, 0.733, -0.083]` | `[0.130, 1.489, 0.102]` | Thoracic, abdominal, pelvic organs |
| `skeleton` | 241 | 627,310 | `[-0.174, 0.009, -0.113]` | `[0.335, 1.705, 0.137]` | Bilateral minus right arm (`arm_right`) & jaw (`mouth_throat`) |
| `muscles` | 439 | 1,213,714 | `[-0.266, 0.007, -0.130]` | `[0.330, 1.678, 0.128]` | 432 muscles + 7 connective tissues; right arm in `arm_right` |
| `vessels` | 622 | 1,675,969 | `[-0.230, 0.003, -0.113]` | `[0.332, 1.701, 0.136]` | Bilateral arteries/veins minus right arm (`arm_right`) |
| `nervous` | 545 | 1,343,860 | `[-0.197, 0.007, -0.112]` | `[0.334, 1.701, 0.130]` | Brain, spinal cord, nerves minus right arm (`arm_right`) |
| `arm_right` | 362 | 429,778 | `[-0.335, 0.699, -0.111]` | `[-0.084, 1.427, 0.097]` | Right upper limb bones, muscles, vessels, nerves (`18 PIVOT_*`) |
| `mouth_throat` | 23 | 60,979 | `[-0.070, 1.456, -0.049]` | `[0.052, 1.591, 0.091]` | `Mandible`, teeth, tongue, pharynx, larynx, salivary glands |
| `ear` | 6 | 32,640 | `[-0.051, 1.574, -0.014]` | `[0.051, 1.590, 0.005]` | Bilateral inner/middle ear |
| `repro_male` | 10 | 8,003 | `[-0.036, 0.727, -0.045]` | `[0.036, 0.859, 0.106]` | Male pelvic/reproductive only |
| `skin` | 1 | 12,752 | `[-0.299, 0.015, -0.124]` | `[0.299, 1.656, 0.119]` | Generated low-poly shell |

## 3. Exact Alignment & Asset Defects Discovered
1. **`skin.glb` Head & Fingertip Truncation (Asset Limitation)**: `skin.glb` stops at `Y = 1.656 m` while `skeleton.glb` reaches `Y = 1.705 m` (`4.9 cm` skull crown protrusion above the shell) and stops at `X = ±0.299 m` while hand phalanges reach `X = ±0.335 m`.
2. **Heart Coronary Overlay Sync Defect**: `HeartCoronaryOverlay` in `ZAnatomyBody.tsx` rendered the 14 coronary/great-vessel meshes from `organ_heart.glb` statically while `HEART_MESHES` in `organs.glb` pulsed during heartbeat. Fixed in `ZAnatomyBody.tsx` so the coronary overlay scales/pulses synchronously around `heartPivot`.
3. **Missing `.blend` Source & Offline Environment**: No `.blend` / `.blend1` source file is present in the workspace, and external network access is unavailable in this sandbox to download `Z-Anatomy.zip` or HuBMAP Female GLBs, nor is a Blender binary installed in this sandbox to re-export GLBs. Therefore, no GLB geometry files were re-exported; `blender/validate_assembly.py` and `public/models/assembly_manifest.json` were added for reproducible validation when run with Blender locally.
