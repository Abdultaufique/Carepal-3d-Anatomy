# Clinical Anatomy Mapping Report

## Reusable Mapping Registry (`src/data/clinicalAnatomyRegistry.ts`)
Maps verified clinical terms across Orthopedics (`Femur`, `Tibia`, `Fibula`, `Humerus`, `Radius`, `Ulna`, `Vertebrae`, `Pelvis`), Dental (`Mandible`, `Maxilla`, `Upper_teeth`, `Lower_teeth`), Neurology (`Brain`, `Spinal_cord`), Cardiovascular (`Heart`, `Aorta`), Respiratory (`Lungs`, `Trachea`), Renal (`Kidney`, `Ureter`, `Urinary_bladder`), and GI (`Stomach`, `Liver`, `Small_intestine`, `Large_intestine`) with left/right/bilateral laterality resolution.

## Shared 3D Viewer Reuse (`src/components/clinical/ClinicalCaseDetailView.tsx`)
- Reuses `AnatomyCanvas` + `ZAnatomyBody` + `CanvasStageToolbar` with patient sex/anatomy settings.
- Highlights only verified `anatomyFindings` meshes via `meshOverrides`.

## Missing Anatomy Assets (Honest Reporting)
- Dedicated single-tooth cross-section GLB (separate enamel, dentin, pulp, root sub-meshes) and 3D surgical implant/plaster cast overlay GLBs are not bundled in `public/models/`; `available_3d_asset` is set to `false` for `tooth-layers-detailed` and an honest unavailability note is displayed in the UI.
