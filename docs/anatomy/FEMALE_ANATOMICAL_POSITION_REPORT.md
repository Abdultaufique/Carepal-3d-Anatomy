# Female Anatomical Position Report

All coordinates are in CarePal's shared Y-up meters coordinate frame (`anatomy-female.glb`, `1.620 m` tall).

| Region | Relationship Verified | Measured Coordinates (m) |
| --- | --- | --- |
| **Thorax** | Heart sits between right & left lungs, shifted slightly left (`+X`) | `lung_r`: `x=-0.056`, `heart`: `x=+0.022`, `lung_l`: `x=+0.069` |
| **Airway** | Trachea descends midline to bronchi bifurcation | `trachea`: `(0.001, 1.320, -0.014)` → `bronchi`: `(0.019, 1.230, -0.020)` |
| **Boundary** | Diaphragm separates thorax (`y > 1.11`) from abdomen (`y < 1.11`) | `diaphragm`: `(-0.004, 1.106, +0.014)` |
| **Upper Abdomen** | Liver right (`-X`), stomach left (`+X`), pancreas posterior to stomach, spleen left lateral posterior | `liver`: `(-0.011, 1.119, +0.018)`, `stomach`: `(+0.030, 1.114, +0.029)`, `pancreas`: `(+0.005, 1.074, +0.012)`, `spleen`: `(+0.065, 1.104, -0.007)` |
| **Retroperitoneum** | Kidneys posterior (`z=-0.016`) on either side of vertebral column | `kidney_r`: `(-0.044, 1.056, -0.016)`, `kidney_l`: `(+0.046, 1.069, -0.016)` |
| **Intestines** | Small intestine central/anterior, colon frames around it | `small_intestine`: `(+0.006, 0.994, +0.029)`, `colon`: `(-0.004, 0.971, -0.021)` |
| **Pelvis** | Bladder anterior, uterus posterior to bladder, vagina inferior/posterior, ovaries lateral | `bladder`: `z=+0.002`, `uterus`: `z=-0.023`, `vagina`: `y=0.832, z=-0.044`, `ovary_r/l`: `x=-0.054/+0.043` |
