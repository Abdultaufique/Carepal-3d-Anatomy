# Blood Pressure Cardiovascular Rendering Report

- Upgraded `CARDIOVASCULAR_FOCUS` opacity tiers in `src/utils/anatomyFocusMaterials.ts`:
  - **Heart, Aorta & Coronary Arteries (`TARGET_ORGAN`):** `100%` opaque (`depthWrite: true`)
  - **Pulmonary Vessels & SVC (`PULMONARY_CONTEXT`):** `82%` opacity (`depthWrite: false`)
  - **Lungs (`LUNG_CONTEXT`):** `20%` opacity (`depthWrite: false`)
  - **Trachea & Bronchi (`AIRWAY_CONTEXT`):** `15%` opacity (`depthWrite: false`)
  - **Ribs, Sternum & Skeleton (`TRANSLUCENT_SKELETON`):** `4%` opacity (`depthWrite: false`)
  - **External Skin (`GHOSTED_EXTERNAL_SKIN`):** `3%` opacity (`depthWrite: false`)
  - **Abdominal / Pelvic / Non-Target Vessels (`HIDDEN_NON_TARGET`):** hidden (`visible: false`)
- Tightened `systolicBp` camera focus framing (`[0.22, 1.37, 0.78]` → `[0.01, 1.29, 0.01]`) so the heart and aortic arch stay centered inside the viewer.
- Removed `abdominal aorta` from `TARGET_ORGAN` in thoracic systolic focus so no bright vertical lower-torso arterial column distracts below the heart.
