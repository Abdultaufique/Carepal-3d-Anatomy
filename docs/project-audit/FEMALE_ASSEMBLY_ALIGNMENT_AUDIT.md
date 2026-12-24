# Female Assembly Alignment Audit

## 1. Root Cause of the Misalignment
The previous integration replaced the `skeleton` group inside `public/models/female/anatomy-female.glb` (Open Anatomy 3D) directly with `public/models/female/bonehub-skeleton.glb` (BoneHub Visible Human Female CT `02_Female`).

Inspection of both assets in Y-up meters revealed **fundamental source and pose incompatibility**:

| Aspect | `anatomy-female.glb` (Open Anatomy 3D) | `bonehub-skeleton.glb` (BoneHub CT `02_Female`) |
| --- | --- | --- |
| **Source Donor / Pose** | Standing A-pose (legs apart, feet flat, arms abducted) | Supine CT scan (59y, 157 cm donor; feet together/plantarflexed, knees inward) |
| **Total Height** | `1.620 m` (`y = 0.000..1.620`) | `1.717 m` (`y = 0.005..1.722`) |
| **Skull Center** | `(-0.001, +1.538, -0.007)` | `(+0.002, +1.642, -0.005)` (+10.4 cm higher) |
| **Pelvis Center** | `(+0.000, +0.913, -0.042)` | `(+0.004, +0.922, -0.032)` |
| **Knee (Patella) X** | `±0.109 m` (`y = 0.482`) | `±0.088 m` (`y = 0.514`) |
| **Ankle / Foot X** | `±0.137 m` (`y = 0.047`) | `±0.040 m` (`y = 0.140`, ~3.4x narrower & plantarflexed) |
| **Upper Limbs** | Complete (`clavicle`, `scapula`, `humerus`, `forearm`, `hand` L/R) | `CLAVICLE` & `HAND` only (`humerus`, `radius`, `ulna`, `scapula` absent in CT dataset) |

## 2. Why Rigid Alignment Cannot Merge Both Sources
- Scaling BoneHub to match skull height (`0.938x`) drops BoneHub's pelvis below Open Anatomy's pelvis while BoneHub's ankles (`x = ±0.04 m`) still cluster near the midline instead of Open Anatomy's standing feet (`x = ±0.137 m`).
- Missing upper-limb bones in BoneHub `02_Female` leave the arms incomplete when mixed with Open Anatomy's A-pose skin.

## 3. Resolution Selected (Task 46 Section 5 — Option B)
- **Integrated Body Modes** (External Skin, Internal Anatomy, Muscles, Cases, Treat, Nurse Assessment External/Internal/Muscles): use **`anatomy-female.glb`'s own single-root compatible assembly** (`skin`, `skeleton` [28 nodes], `muscles`, `organs`, `vessels`, `nerves`, female reproductive structures) so every bone fits inside the female skin with aligned legs, feet, pelvis, arms, hands, skull, and torso.
- **Skeleton Only Mode** (`viewMode === 'skeleton'` / `nurseMode === 'skeleton'`): render **`bonehub-skeleton.glb`** at its true, undistorted CT proportions (`135` individually selectable bones) with `anatomy-female.glb` hidden so there is zero overlap or duplicate skeleton.
