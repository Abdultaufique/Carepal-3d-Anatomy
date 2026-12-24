# Female Organ Alignment Report

## 1. Audited Female Organ Inventory (`public/models/female/anatomy-female.glb`, Y-up meters)

### Thoracic Region
| Structure | Mesh Name | Node Translation (m) | Approx Y Range (m) | Notes |
| --- | --- | --- | --- | --- |
| Right Lung | `lung_r` | `(-0.056, +1.188, -0.005)` | `1.052..1.324` | Right thoracic cavity |
| Left Lung | `lung_l` | `(+0.069, +1.226, -0.004)` | `1.125..1.328` | Left thoracic cavity |
| Heart | `heart` | `(+0.022, +1.207, +0.012)` | `1.162..1.251` | Mediastinum, slightly left |
| Trachea | `trachea` | `(+0.001, +1.320, -0.014)` | `1.260..1.380` | Descends to carina |
| Bronchi | `bronchi` | `(+0.019, +1.230, -0.020)` | `1.188..1.272` | Bifurcates into lungs |
| Larynx | `larynx` | `(-0.007, +1.274, +0.033)` | `1.117..1.430` | Source mesh spans 31 cm (`scale=0.156`); rendered semi-translucent (`0.22`) outside Respiratory preset so heart/trachea stay unobstructed |
| Diaphragm | `diaphragm` | `(-0.004, +1.106, +0.014)` | ~`1.106` | Located in `muscles` group in GLB; promoted to `'organs'` visibility with `#B85D58` (`opacity=0.72`) to separate thorax & abdomen |

### Abdominal Region
| Structure | Mesh Name | Node Translation (m) | Notes |
| --- | --- | --- | --- |
| Liver | `liver` | `(-0.011, +1.119, +0.018)` | Right upper abdomen (`#864536`) |
| Stomach | `stomach` | `(+0.030, +1.114, +0.029)` | Left upper abdomen (`#D58D91`) |
| Pancreas | `pancreas` | `(+0.005, +1.074, +0.012)` | Posterior to stomach (`#C5A06C`) |
| Spleen | `spleen` | `(+0.065, +1.104, -0.007)` | Left lateral posterior (`#78445A`) |
| Left Kidney | `kidney_l` | `(+0.046, +1.069, -0.016)` | Left retroperitoneal (`#984D47`) |
| Right Kidney | `kidney_r` | `(-0.044, +1.056, -0.016)` | Right retroperitoneal (`#984D47`) |
| Small Intestine | `small_intestine` | `(+0.006, +0.994, +0.029)` | Central abdomen (`#E7A19D`) |
| Large Intestine | `colon` | `(-0.004, +0.971, -0.021)` | Frames small intestine (`#C9827E`) |

### Pelvic & Reproductive Region
| Structure | Mesh Name | Node Translation (m) | Notes |
| --- | --- | --- | --- |
| Urinary Bladder | `bladder` | `(-0.003, +0.861, +0.002)` | Anterior (`z=+0.002`, `#D7A0A0`) |
| Uterus | `uterus` | `(-0.005, +0.863, -0.023)` | Posterior to bladder (`z=-0.023`, `#C86D7A`) |
| Vagina | `vagina` | `(-0.004, +0.832, -0.044)` | Inferior/posterior (`y=0.798..0.866`, `#C86D7A`) |
| Left Ovary | `ovary_l` | `(+0.043, +0.887, -0.008)` | Left lateral (`#E3B898`) |
| Right Ovary | `ovary_r` | `(-0.054, +0.885, -0.008)` | Right lateral (`#E3B898`) |
| Fallopian Tubes | `fallopian_tubes` | `(-0.004, +0.887, -0.007)` | Extends laterally from uterus (`#C86D7A`) |
| Breasts | `breast_l`, `breast_r` | `(-0.038/+0.059*, +1.198, +0.079)` | Hidden in non-reproductive internal views so thoracic organs stay clear; `*breast_l` has `trans.x=-0.038` in source GLB |

## 2. Verification
- `npm run build`, `npm run lint`, and `npm test` executed after final edits.
- **Browser Screenshot Limitation:** Chrome DevTools (`DevToolsActivePort`) is unavailable in this environment, so live browser screenshots could not be captured in this session.
