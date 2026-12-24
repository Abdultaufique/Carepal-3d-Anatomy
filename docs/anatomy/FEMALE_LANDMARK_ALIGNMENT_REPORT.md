# Female Landmark Alignment Report

## Integrated Assembly Landmarks (`anatomy-female.glb`, Single Shared Root, 1.620 m Y-up)
| Landmark | Left / Midline (m) | Right (m) | Alignment Status |
| --- | --- | --- | --- |
| **Skull** | `(-0.001, +1.538, -0.007)` | — | Centered inside female head skin (`y_max = 1.620`) |
| **Mandible / Teeth** | `(-0.001, +1.459, +0.029)` | — | Aligned with jaw & oral cavity |
| **Cervical Spine** | `(-0.000, +1.409, -0.030)` | — | Aligned with neck |
| **Sternum / Thorax** | `(-0.003, +1.233, +0.052)` | — | Encloses heart & lungs |
| **Humerus / Forearm / Hand** | `(+0.171..+0.218, +1.180..+0.760)` | `(-0.165..-0.218, +1.179..+0.761)` | Aligned inside A-pose arms |
| **Pelvis** | `(+0.000, +0.913, -0.042)` | — | Aligned with hip joints & female pelvic organs |
| **Femur / Patella (Knee)** | `(+0.109, +0.482, +0.029)` | `(-0.109, +0.482, +0.028)` | Aligned inside external thighs & knees |
| **Lower Leg / Foot** | `(+0.138, +0.047, +0.052)` | `(-0.136, +0.046, +0.053)` | Aligned inside external calves & feet |

## Standalone CT Skeleton Landmarks (`bonehub-skeleton.glb`, Skeleton Only Mode, 1.717 m Y-up)
- Rendered independently in Skeleton Only mode at true CT donor proportions (`Skull` `+1.642`, `Hip` `±0.075 / +0.922`, `Patella` `±0.088 / +0.514`, `Talus` `±0.040 / +0.140`) with no distortion or incompatible skin overlay.
