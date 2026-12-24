# CarePal 3D — Project Health Audit

## 1. Current Architecture
- **Frontend Stack**: Vite 8, React 19, TypeScript, React Three Fiber v9 (`@react-three/fiber`), `@react-three/drei`, Three.js, Zustand (`useAppStore`, `useExplorerStore`, `useCameraStore`), Recharts, Tailwind CSS v4.
- **Shared 3D Pipeline**: Single `AnatomyCanvas` (`src/scene/AnatomyCanvas.tsx`) with `ACESFilmicToneMapping`, sRGB output, `RoomEnvironment` studio lighting, `ContactShadows`, `EffectComposer` (Bloom + Vignette), and `SharedCameraRig` auto-fitting `meta.json` bounds.
- **Pages Using 3D**:
  - `Body3DPage`: Full-body interactive explorer + Conditions player.
  - `InsightsPage`: 3-column Live Body Response dashboard (vital sliders, 3D viewer, physiological response panel).
  - `CasesPage`: Clinical case timeline (Kidney Stone flagship + 14 conditions).
  - `TreatPage`: 25 treatment scripts via `TreatScene` + `OrganInspectorCard`.
  - `OrgansPage`: Dedicated single-organ viewer (`public/models/organs/organ_<id>.glb`).

## 2. Complete 3D Model Inventory (Verified from GLB Binary Headers)
All body GLBs share one Y-up metric coordinate space (`public/models/meta.json`: `min [-0.335, 0.003, -0.130]`, `max [0.335, 1.705, 0.137]`, height `1.702 m`).

| File | Size (bytes) | Meshes | Materials | Triangles | BBox Min (m) | BBox Max (m) | Rig / Notes |
|---|---:|---:|---:|---:|---|---|---|
| `arm_right.glb` | 1,776,624 | 362 | 25 | 429,778 | `[-0.335, 0.699, -0.111]` | `[-0.084, 1.427, 0.097]` | **18 PIVOT nodes** (`PIVOT_Shoulder_R > PIVOT_Elbow_R > PIVOT_Wrist_R > 15 finger pivots`) |
| `ear.glb` | 122,288 | 6 | 3 | 32,640 | `[-0.051, 1.574, -0.014]` | `[0.051, 1.590, 0.005]` | Bilateral Cochlea, Tympanic membrane, Vestibule |
| `mouth_throat.glb` | 224,220 | 23 | 13 | 60,979 | `[-0.070, 1.456, -0.049]` | `[0.052, 1.591, 0.091]` | `Mandible`, teeth, `Tongue`, `Epiglottis`, pharynx, larynx, salivary glands |
| `muscles.glb` | 4,355,228 | 439 | 5 | 1,213,714 | `[-0.266, 0.007, -0.130]` | `[0.330, 1.678, 0.128]` | Right arm removed into `arm_right.glb` |
| `nervous.glb` | 4,624,328 | 545 | 25 | 1,343,860 | `[-0.197, 0.007, -0.112]` | `[0.334, 1.701, 0.130]` | Right arm nerves removed into `arm_right.glb` |
| `organs.glb` | 1,159,516 | 69 | 28 | 367,363 | `[-0.131, 0.733, -0.083]` | `[0.130, 1.489, 0.102]` | Heart, lungs, bronchi, liver, stomach, intestines, kidneys, ureters, bladder, urethra |
| `repro_male.glb` | 37,220 | 10 | 5 | 8,003 | `[-0.036, 0.727, -0.045]` | `[0.036, 0.859, 0.106]` | Male pelvic/reproductive structures only |
| `skeleton.glb` | 2,305,528 | 241 | 5 | 627,310 | `[-0.174, 0.009, -0.113]` | `[0.335, 1.705, 0.137]` | Right arm bones & `Mandible` removed into `arm_right.glb` & `mouth_throat.glb` |
| `skin.glb` | 36,044 | 1 | 1 | 12,752 | `[-0.299, 0.015, -0.124]` | `[0.299, 1.656, 0.119]` | Approximate generated low-poly shell (`shell_src.001`), stops at `y=1.656` |
| `vessels.glb` | 5,916,640 | 622 | 10 | 1,675,969 | `[-0.230, 0.003, -0.113]` | `[0.332, 1.701, 0.136]` | Right arm vessels removed into `arm_right.glb` |

Plus 11 organ packs in `public/models/organs/organ_*.glb` and 8 prop packs in `public/models/props/prop_*.glb`.

## 3. Root Causes Identified
1. **Missing Right Arm & Missing Jaw/Teeth**: `skeleton.glb`, `muscles.glb`, `vessels.glb`, and `nervous.glb` had the patient's right arm (`-X`) moved into `arm_right.glb` and the mandible/teeth moved into `mouth_throat.glb`. Disabling `arm_right` and `mouth_throat` by default caused a one-armed body and an incomplete jaw/face.
2. **Blender Pipeline Mismatch**: `blender/build_body.py` referenced a missing `public/source-models/Z-Anatomy.blend`, exported `skin_shell.glb` instead of `skin.glb`, and conflicted with `blender/export.py` (which exported a monolithic `patient.glb`). No `.blend` / `.blend1` source file is present in the workspace.
3. **Unwanted Oxygen/Blood Particle Flow**: `PhysiologyParticles.tsx` rendered circulating sphere dots along `arterialCurve` and `venousCurve` across the body.
4. **External Body Shell & Female Coverage**: `skin.glb` is a 12,752-triangle generated shell lacking detailed facial features and fingers. No female pelvic/reproductive GLB is bundled offline, and external network access is unavailable in this sandbox to download HuBMAP/Z-Anatomy sources.

## 4. Reference Benchmark (`https://carepal-recovery-atlas.vercel.app/`)
- **Status**: **UNABLE TO BENCHMARK LIVE** — this sandbox environment has no external network access and no active headless browser connection. Per project rules, no benchmark observations are invented.

## 5. Dependency Map & Test Coverage
- **Unit tests**: 11 test files, 35 tests passing (`vitest run`), validating mesh name canonicalization (`canon`, `restoreNames`), `recenterPivots`, `ensureBaselineTransforms`, `armIk` reach, `anatomyAnchors`, `effectsMap` vital reactions, and `treatments` script integrity.
- **Runtime `/selftest` & `/qa`**: Available in app routes; require an interactive WebGL browser session to execute.
