# Female Pelvic & Reproductive Anatomy Report (`FEMALE_PELVIC_ANATOMY_REPORT.md`)

- **Source Meshes (`public/models/female/anatomy-female.glb`, Open Anatomy 3D, CC BY 4.0)**:
  - Pelvis & Pelvic Floor: `pelvis`, `pelvic_floor`
  - Urinary: `bladder`, `kidney_l`, `kidney_r`, `ureter_l`, `ureter_r`
  - Reproductive: `uterus`, `ovary_l`, `ovary_r`, `fallopian_tubes`, `vagina`, `breast_l`, `breast_r`
- **UI & Selection**: Added a **Female Reproductive System** quick-select group in `src/components/AnatomySidebar.tsx` when Female is active, allowing one-click isolation and inspection of `Uterus`, `L. Ovary`, `R. Ovary`, `Fallopian Tubes`, `Vagina`, and `Bladder` in `OrganDetailViewer`. Male reproductive structures (`repro_male.glb`) remain excluded when Female is selected.
