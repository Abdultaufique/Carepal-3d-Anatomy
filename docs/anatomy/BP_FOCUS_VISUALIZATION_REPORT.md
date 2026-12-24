# Blood Pressure Focus Visualization Report

- **Focus Mode (`CARDIOVASCULAR_FOCUS`):** Activated automatically when `Systolic Blood Pressure` or `Diastolic Blood Pressure` is selected inside `VitalsDetailView.tsx`, and cleared when selecting `Full Body` or any other vital.
- **Inline Controls (Left Panel):** Selected BP card shows an `Immediate Response | Long-Term Effects` toggle, live systolic pressure-wave SVG gauge, afterload label (`Reduced` / `Baseline` / `Elevated` / `High`), pulse pressure (`PP`), peak wave multiplier (strictly independent of Heart Rate), and compact opacity legend.
- **Male & Female Parity:** Both `ZAnatomyBody.tsx` and `OpenAnatomyFemaleBody.tsx` classify meshes using `classifyMeshForCardiovascularFocus`.
- **Browser Screenshot Limitation:** Chrome DevTools (`DevToolsActivePort`) is unavailable in this environment.
