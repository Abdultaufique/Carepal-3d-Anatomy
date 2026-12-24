# CarePal 3D Human Body Realism Audit (`BODY_REALISM_AUDIT.md`)

## 1. Asset Inventory & Geometry Inspection (`public/models/`)
| Asset | File Size | Mesh Count | Notes |
|---|---:|---:|---|
| `skin.glb` | 35 KB | 1 (`Skin`) | Coarse low-poly translucent envelope generated from Z-Anatomy; lacks sculpted facial features (eyes/lips/nostrils) and finger separation. |
| `muscles.glb` | 4,253 KB | 439 | Detailed Z-Anatomy left/right skeletal muscles + connective tissue (`Linea alba`, `Iliotibial tract`, tendons), minus right arm. |
| `arm_right.glb` | 1,735 KB | 380 | Articulated right-arm rig (`PIVOT_Shoulder_R` > `PIVOT_Elbow_R` > `PIVOT_Wrist_R` > fingers) containing `UPPER__*`, `FORE__*`, `HAND__*` muscles, bones, vessels, and nerves. |
| `skeleton.glb` | 2,251 KB | — | Full bilateral skeleton + upper/lower teeth (minus right arm and mandible). |
| `mouth_throat.glb` | 219 KB | 23 | `Mandible`, `Tongue`, `Gingiva`, pharynx, larynx, salivary glands. |
| `organs.glb` | 1,132 KB | — | Thoracic, abdominal, and pelvic internal organs. |
| `vessels.glb` | 5,778 KB | — | Arterial and venous trees. |

## 2. Verified Root Causes of Screenshot Issues
1. **Flat red muscular mannequin appearance**:
   - `skin.glb` is a coarse 35 KB shell rendered with `transparent: true, depthWrite: false` even at `skinOpacity: 0.92` (`isOpaque = systemId !== 'skin' && effectiveOpacity >= 0.99`), while `Muscles` mode hides `skin` and exposes all 439 muscle meshes.
2. **Rough / incomplete-looking face**:
   - In `Muscles` mode, facial muscles are individual anatomical slips with gaps between them; `skin.glb` (35 KB) has no sculpted facial anatomy or eye/lip textures.
3. **Different material colours on the two arms**:
   - `buildAnatomicalMaterial` enabled `vertexColors: hasVertexColors` on both `muscles.glb` and `arm_right.glb`. Different baked vertex colors between `muscles.glb` (left arm) and `arm_right.glb` (right arm) tinted the two arms differently.
4. **Yellow-green patches on the legs**:
   - `muscles.glb` vertex colors on leg tendons/fascia tinted the `MeshStandardMaterial` color into yellow-green patches.
5. **White vertical strip along the torso**:
   - `Linea alba` (connective tissue in `muscles.glb`) was colored bright `#e6dfd3` by `isConnectiveTissueMesh`, creating a stark white midline stripe.
6. **Inconsistent surface smoothness & transparency sorting**:
   - `skin` always forced `depthWrite = false` and `transparent = true`, causing self-sorting artifacts at high opacity.

## 3. Source Asset Limitation (Honest Report)
- No higher-resolution commercial-licensed sculpted external human body GLB is present in this offline workspace. `skin.glb` remains a 35 KB reference envelope; replacing it with a sculpted external human mesh requires adding a licensed high-poly body GLB via the Blender pipeline.
