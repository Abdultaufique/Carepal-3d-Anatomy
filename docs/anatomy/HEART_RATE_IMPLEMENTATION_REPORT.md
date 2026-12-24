# Heart Rate Implementation Report

- **Focus Mode (`HEART_RATE_FOCUS`):** Smoothly zooms to the heart (`[0.22, 1.38, 0.72]` → `[0.02, 1.28, 0.01]`), keeps heart & coronary vessels at `100%` opacity, lungs at `20%`, airways at `15%`, ribs/sternum/skeleton at `4%`, external skin at `3%`, and hides unrelated abdominal/pelvic organs.
- **Smooth Phase-Accumulated Cardiac Cycle:**
  - Male (`ZAnatomyBody.tsx`): separates atrial kick (`0.82..1.00`) on `Left/Right atrium` and ventricular systole (`0.00..0.32`) on `Left/Right ventricle`, followed by diastolic relaxation (`0.32..0.82`), using `heartPhaseRef` accumulated by `delta * (bpm / 60)` (`1.5 s` at `40 BPM`, `1.0 s` at `60 BPM`, `0.5 s` at `120 BPM`).
  - Female (`OpenAnatomyFemaleBody.tsx`): uses smooth phase accumulation (`delta * (bpm / 60)`) with systolic contraction (`1 - 0.048 * systole`) on `heart`.
- **Educational Indicators (`computeHeartRateCycleMetrics`):**
  - Displays cycle duration (`sec` / `ms`), Ventricular Filling Time reserve bar, Myocardial O₂ Demand bar, and live ECG waveform inside the selected Heart Rate card—without modifying BP, SpO₂, or recorded vitals.
- **Browser Screenshot Limitation:** Chrome DevTools (`DevToolsActivePort`) is unavailable in this environment.
