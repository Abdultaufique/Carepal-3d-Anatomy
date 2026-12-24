# CarePal Left vs Right & External Body Anatomy Audit (`LEFT_RIGHT_ANATOMY_AUDIT.md`)

## 1. Verified Runtime Asset Inventory (`public/models/`)
- `skin.glb` (35 KB): 1 mesh (`shell_src.001`), **6,414 vertices / 12,752 triangles**, Y bounds `0.015..1.656 m`, X bounds `-0.299..+0.299 m`. Coarse low-poly envelope without UV textures, sculpted facial features (eyes/lips/nostrils), or separated 5-finger hand geometry.
- `muscles.glb` (4,253 KB): **439 meshes** (bilateral torso/head/neck/legs + left arm/forearm/hand; right arm excluded).
- `arm_right.glb` (1,735 KB): **380 meshes** (`362` `UPPER__/FORE__/HAND__` meshes, including **273** `HAND__*` meshes: intrinsic muscles, tendon sheaths, retinacula, palmar aponeurosis, bones, digital vessels, and digital nerves).
- `skeleton.glb` (2,251 KB): Complete bilateral skeleton including **41** left-hand bone meshes (`carpal`, `metacarpal`, `phalanx`, etc.).

## 2. Left vs Right Arm & Hand Comparison
| Structure Group | Left Side (`muscles.glb` / `skeleton.glb`) | Right Side (`arm_right.glb`) |
|---|---:|---:|
| Upper Arm + Forearm + Hand Muscles | 56 (`muscles.glb`) | 89+ (`UPPER__`/`FORE__` + `HAND__` muscles) |
| Intrinsic Hand Muscles (`thenar`, `hypothenar`, `lumbricals`, `interossei`) | 17 (`muscles.glb`) | Included in `273` `HAND__*` |
| Fibrous Finger Sheaths, Retinacula & Palmar Aponeurosis | **0 (missing from `muscles.glb`)** | Present (`Common flexor tendon sheath.r*`, `Cruciform part of fibrous sheath*`, `Extensor/Flexor retinaculum*`, `Palmar aponeurosis.r*`) |
| Skeletal Hand Bones | 41 (`skeleton.glb`) | Included in `HAND__*` (`bone`) |
| External Skin Coverage (`skin.glb`) | Coarse 12,752-tri envelope (no separated fingers) | Coarse 12,752-tri envelope (no separated fingers) |

## 3. Root Cause Summary
1. **Why Left Hand Shows Exposed Bones When Skeleton Is Visible**: `muscles.glb` contains the left intrinsic palm muscles (`Abductor/Opponens/Flexor pollicis brevis.l`, `Dorsal/Palmar interossei muscles of hand.l`, `Lumbrical muscles of hand.l`), but lacks left-hand fibrous finger tendon sheaths and palmar aponeurosis that `arm_right.glb` has on the right hand. When `skeleton` is enabled alongside `muscles`, the left fingers have bare phalanges protruding past the palm muscles.
2. **Why External Body Lacks Sculpted Face & Separated Fingers**: `skin.glb` is a 35 KB (12,752-triangle) coarse envelope generated from Z-Anatomy without sculpted facial anatomy or separated 5-finger geometry. Achieving a photorealistic sculpted exterior requires replacing `skin.glb` with a licensed high-resolution human body mesh (e.g., MPFB2 / MakeHuman CC0 or commercial anatomical exterior) aligned to the same Y-up 1.70 m coordinate space.
3. **4-Mode UI Access**: Updated `AnatomySidebar.tsx` to provide all 4 primary modes (`External`, `Muscles`, `Internal`, `Skeleton`) directly at the top of the Z-Anatomy Layers panel.
