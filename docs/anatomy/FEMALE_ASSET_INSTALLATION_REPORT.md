# Female Asset Installation Report (`FEMALE_ASSET_INSTALLATION_REPORT.md`)

## 1. Downloaded & Installed Female GLBs (`public/models/female/`)
Downloaded via `scripts/download_assets.py` from Marrow (`https://marrow-atlas.netlify.app/downloads/`, CC BY-SA 4.0, derived from Z-Anatomy and BodyParts3D) and installed into `public/models/female/`:

| System | Installed File | Source File | Size (bytes) | Meshes | Triangles | Licence |
|---|---|---|---|---|---|---|
| External Skin | `public/models/female/skin.glb` | `female-skin.lo.cba38f13ec.glb` | 243,004 | 1 (`skin@f`) | 59,998 | CC BY-SA 4.0 |
| Skeleton & Pelvis | `public/models/female/skeleton.glb` | `female-skeletal.lo.b86a9274bd.glb` | 401,928 | 21 | 80,017 | CC BY-SA 4.0 |
| Organs & Reproductive | `public/models/female/organs.glb` | `female-organs.lo.b62a625bbd.glb` | 477,576 | 32 | 87,611 | CC BY-SA 4.0 |
| Vessels & Heart | `public/models/female/vessels.glb` | `female-vascular.lo.7f3c51627d.glb` | 374,468 | 28 | 69,626 | CC BY-SA 4.0 |
| Nervous System | `public/models/female/nervous.glb` | `female-nervous.lo.54deb14d3d.glb` | 388,496 | 37 | 66,014 | CC BY-SA 4.0 |
| Ligaments | `public/models/female/ligaments.glb` | `female-ligaments.lo.8d714ef0bb.glb` | 66,212 | 10 | 11,160 | CC BY-SA 4.0 |

## 2. Rejected / Missing Assets (Reported Honestly)
- `female_base_rigged.glb` (Innerscene): Rejected because the downloaded response was a 0-triangle text stub (`BULK DOWNLOADS ARE NOT ALLOWED`).
- `public/models/female/muscles.glb`: **Missing** — Marrow does not distribute a female-specific muscular GLB. CarePal does not substitute the male muscular GLB.
