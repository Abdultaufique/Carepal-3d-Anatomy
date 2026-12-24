# Blood Pressure Anatomical Isolation Test Report

- Verified in `src/utils/anatomyFocusMaterials.test.ts` across both Male (Z-Anatomy) and Female (Open Anatomy 3D):
  - Heart & Aorta → `TARGET_ORGAN` (`1.00`)
  - Pulmonary vessels → `PULMONARY_CONTEXT` (`0.82`)
  - Lungs → `LUNG_CONTEXT` (`0.20`)
  - Trachea/Bronchi → `AIRWAY_CONTEXT` (`0.15`)
  - Sternum/Skeleton → `TRANSLUCENT_SKELETON` (`0.04`)
  - Skin → `GHOSTED_EXTERNAL_SKIN` (`0.03`)
  - Liver/Uterus/non-target vessels → `HIDDEN_NON_TARGET` (`visible: false`)
- Verified `npm run build`, `npm run lint` (0 warnings, 0 errors), and `npm test`.
