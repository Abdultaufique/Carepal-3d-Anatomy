# Diastolic BP Visualization Report

- Added `DIASTOLIC_BP_FOCUS` reusing the same full-body scene, camera focus, and `anatomyFocusMaterials.ts` opacity tiers (`100%` heart/aorta/coronary, `82%` pulmonary, `20%` lungs, `15%` airways, `4%` skeleton, `3%` skin, hidden non-target organs).
- Implemented `computeDiastolicPressureMetrics(systolicBp, diastolicBp)` in `src/utils/anatomyFocusMaterials.ts` keeping systolic peak and heart rate strictly independent.
- Added diastolic-specific UI inside the selected Diastolic BP card: independent peak/trough aortic waveform SVG, derived Pulse Pressure (`SBP − DBP`), Systemic Vascular Resistance (`SVR`) label, Coronary Perfusion (diastole) educational indicator bar, and `Immediate Response | Long-Term Effects` toggle.
- Works identically on both Male (Z-Anatomy) and Female (Open Anatomy 3D) models.
