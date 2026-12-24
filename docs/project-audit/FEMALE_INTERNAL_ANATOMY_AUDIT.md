# Female Internal Anatomy Audit

**Asset:** `public/models/female/anatomy-female.glb` (Open Anatomy 3D, CC BY 4.0) — single shared root (`1.620 m` Y-up meters).

## 1. Organs Group (39 Meshes)
| Mesh Name | Verts | Tris | Translation (m) | Scale | Region |
| --- | ---: | ---: | --- | ---: | --- |
| `lung_r` | 8,618 | 10,264 | `(-0.056, +1.188, -0.005)` | 0.136 | Thoracic |
| `lung_l` | 5,225 | 5,800 | `(+0.069, +1.226, -0.004)` | 0.102 | Thoracic |
| `heart` | 11,611 | 14,832 | `(+0.022, +1.207, +0.012)` | 0.061 | Thoracic |
| `trachea` | 383 | 698 | `(+0.001, +1.320, -0.014)` | 0.060 | Thoracic |
| `bronchi` | 921 | 1,204 | `(+0.019, +1.230, -0.020)` | 0.064 | Thoracic |
| `larynx` | 28,618 | 24,570 | `(-0.007, +1.274, +0.033)` | 0.156 | Neck/Thorax (spans 31 cm; dimmed to `0.22` outside Respiratory preset) |
| `esophagus` | 229 | 400 | `(+0.003, +1.252, -0.007)` | 0.121 | Thoracic |
| `thymus` | 284 | 400 | `(-0.002, +1.267, +0.026)` | 0.035 | Thoracic |
| `liver` | 21,712 | 26,886 | `(-0.011, +1.119, +0.018)` | 0.088 | Abdominal |
| `gallbladder` | 298 | 564 | `(-0.032, +1.090, +0.028)` | 0.032 | Abdominal |
| `stomach` | 203 | 400 | `(+0.030, +1.114, +0.029)` | 0.054 | Abdominal |
| `pancreas` | 5,368 | 4,406 | `(+0.005, +1.074, +0.012)` | 0.045 | Abdominal |
| `spleen` | 216 | 400 | `(+0.065, +1.104, -0.007)` | 0.032 | Abdominal |
| `kidney_l` | 213 | 416 | `(+0.046, +1.069, -0.016)` | 0.040 | Abdominal (retroperitoneal) |
| `kidney_r` | 205 | 400 | `(-0.044, +1.056, -0.016)` | 0.040 | Abdominal (retroperitoneal) |
| `adrenal_l` / `adrenal_r` | 281 / 202 | 558 / 400 | `(+0.037 / -0.032, +1.100, -0.014)` | 0.017 | Abdominal |
| `ureter_l` / `ureter_r` | 243 / 303 | 400 / 400 | `(+0.039 / -0.032, +0.990, -0.015)` | 0.100 | Abdominal/Pelvic |
| `small_intestine` | 1,478 | 2,248 | `(+0.006, +0.994, +0.029)` | 0.108 | Abdominal |
| `colon` / `appendix` | 1,255 / 222 | 2,028 / 400 | `(-0.004, +0.971, -0.021)` | 0.120 | Abdominal |
| `bladder` | 300 | 400 | `(-0.003, +0.861, +0.002)` | 0.051 | Pelvic (anterior) |
| `uterus` | 9,077 | 18,580 | `(-0.005, +0.863, -0.023)` | 0.026 | Pelvic (posterior to bladder) |
| `vagina` | 3,766 | 7,528 | `(-0.004, +0.832, -0.044)` | 0.034 | Pelvic (inferior to uterus) |
| `ovary_l` / `ovary_r` | 214 / 207 | 424 / 410 | `(+0.043 / -0.054, +0.886, -0.008)` | 0.011 | Pelvic (lateral) |
| `fallopian_tubes` | 7,212 | 14,349 | `(-0.004, +0.887, -0.007)` | 0.053 | Pelvic |
| `breast_l` / `breast_r` | 19,896 / 19,787 | 39,826 / 39,736 | `(-0.038 / -0.059, +1.198, +0.079)` | 0.052 | Anterior thorax (`breast_l` has `x=-0.038` in source GLB; shown only in `reproductive` preset / external / muscles) |
| `brain`, `cerebellum`, `brainstem`, `pituitary`, `eye_l`, `eye_r`, `tongue`, `pharynx`, `salivary_glands` | — | — | Head/Neck | — | Head/Neck |

## 2. Thoracic Boundary, Vessels & Nerves
- **`diaphragm`** (`4,108` verts, `6,852` tris, `t=(-0.004, +1.106, +0.014)`, `s=0.103`): stored in `muscles` group in source GLB; promoted to `'organs'` visibility (`#B85D58`, `opacity=0.72`).
- **`vessels`** (`22` children): `aorta` (`1,520` tris), `arteries_thorax` (`16,946` tris), `veins_thorax` (`16,730` tris), `coronary_arteries` (`3,904` tris), `pulmonary_vessels` (`2,710` tris), `vena_cava_superior/inferior` (`400` tris each), plus abdomen, pelvis, head, arm, and leg vessels.
- **`nerves`** (`2` children): `spinal_cord` (`400` tris), `cranial_nerves` (`17,818` tris).

## 3. Source Limitations Recorded
- Separate meshes for **rectum**, **cervix**, individual **lung lobes**, and **duodenum/jejunum/ileum** are merged into parent meshes (`colon`, `uterus`, `lung_r`/`lung_l`, `small_intestine`) inside `anatomy-female.glb`.
- `breast_l` is placed at `x=-0.038` (same `-X` side as `breast_r`) in the source Open Anatomy 3D GLB.
- No male prostate or testicular meshes exist in the female model.
