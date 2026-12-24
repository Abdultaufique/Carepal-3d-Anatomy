# Blood Pressure Anatomical Focus Audit

- **Previous Root Cause:** Selecting `Systolic Blood Pressure` flew the camera toward the chest and added subtle emissive highlighting, **but kept ribs, sternum, skin, lungs, and unrelated abdominal/pelvic organs at their default full-body opacities**, obscuring the heart and aorta.
- **Resolution:** Added reusable `CARDIOVASCULAR_FOCUS` isolation via `src/utils/anatomyFocusMaterials.ts` integrated into both `ZAnatomyBody.tsx` (Male Z-Anatomy) and `OpenAnatomyFemaleBody.tsx` (Female Open Anatomy 3D), preserving the single full-body scene and restoring original layers cleanly when `Full Body` or another vital is selected.
