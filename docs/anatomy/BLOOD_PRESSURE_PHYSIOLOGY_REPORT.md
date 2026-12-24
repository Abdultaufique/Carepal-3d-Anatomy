# Blood Pressure Physiology Report

## 1. Architecture
- **`src/utils/bloodPressureSimulation.ts`**: Configurable adult reference policy (`LOW: <90/60`, `ELEVATED: >=130/85`, `SEVERE_HIGH: >=180/120`), arterial pulse waveform amplitude, MAP/PP calculation, urgent evaluation advisories, male/female mesh override generation, and Immediate vs Long-Term educational explanations.
- **`src/components/vitals/PatientPhysiologyViewer.tsx`**: Reusable 3D physiological viewer built on top of the existing `AnatomyCanvas` + `ZAnatomyBody` pipeline (zero duplicate 3D renderer), supporting both Male and Female anatomy via `effectiveSex`.
- **`src/components/vitals/VitalsDetailView.tsx`**: Connects live BP preview presets (`120/80`, `85/55`, `150/95`, `180/120`) and unsaved `+ Log Reading` systolic/diastolic input values directly to `<PatientPhysiologyViewer />` without modifying saved readings until explicitly saved.

## 2. Safety & Clinical Sources
- Clearly separates **Unsaved Preview** vs **Saved Reading**.
- Never automatically modifies recorded heart rate or urine output.
- References included inline: NHLBI, Merck Manual (Low BP & Hypertension), Mayo Clinic, and MoHFW India Hypertension FAQs.
