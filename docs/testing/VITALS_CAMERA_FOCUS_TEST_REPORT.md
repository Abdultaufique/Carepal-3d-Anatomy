# Vitals Camera Focus Test Report

- Default state (`selectedVitalId = null`): full-body framing, all systems visible, zero pre-selected organs.
- Selecting each vital smoothly flies the camera via `useCameraStore.flyTo(cfg.cameraPos, cfg.cameraTarget)` while keeping the exact same full-body scene mounted:
  - `systolicBp` / `diastolicBp` → thorax & major arteries
  - `heartRate` → heart
  - `spo2` / `respiratoryRate` → lungs, trachea/diaphragm, pulmonary vessels
  - `bodyTemp` → full body / brain overview
  - `bloodGlucose` → liver & pancreas
  - `painScore` → body & brain pain-intensity overlay
  - `urineOutput` → kidneys, ureters & urinary bladder
- Pressing `Full Body` clears selection and calls `resetView()`.
- Sex-specific male and female mesh mappings verified in `src/data/vitalsMonitorConfig.test.ts`.
