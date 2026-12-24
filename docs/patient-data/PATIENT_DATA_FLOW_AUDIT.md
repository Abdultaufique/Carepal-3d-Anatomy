# CarePal Patient Data Flow Audit (`PATIENT_DATA_FLOW_AUDIT.md`)

| Field | Input / Source | State Property | Validation Rule | Derived Calculations | SQLite Column | UI Display | 3D Visualization Dependency | Status |
|---|---|---|---|---|---|---|---|---|
| Patient Name | `NurseAssessmentPage` text input | `patientName` | Non-empty trimmed string | — | `patients.full_name` | Header, Records Table, Detail | Patient badge | Verified |
| Patient ID | Server `crypto.randomBytes` | `linkedDbPatient.patient_code` | Unique `CP-XXXXXX` | — | `patients.patient_code` | Records Table, Detail, Delete Modal | `fitDependency` key | Verified |
| Age | Number input | `ageStr` / `age` | `1..120` years | Age-band vital thresholds | `patients.age_at_registration`, `patient_assessments.age_at_assessment` | Above-body card + Left `AGE` annotation | Age-band reference intervals (no fake aging) | Verified |
| Anatomical Reference | Select (`male`/`female`/`child`) | `sex` | `'male'\|'female'\|'child'` | `selectedModelId` | `patients.anatomical_reference` | Profile & Records | Hides `repro_male` for `female`/`child` | Verified |
| Height | Number input (cm) | `heightStr` / `heightCm` | `45..250` cm + adult plausibility check (`>=18y`: warns `<120` or `>230`) | `BMI`, `heightScale = clamp(h/170, 0.72, 1.25)` | `patients.height_cm`, `patient_assessments.height_cm` | Above-body card + Crown-to-sole `HEIGHT` guide | Unified `assemblyScale` on `ZAnatomyBody` + `SharedCameraRig` refit | Verified |
| Weight | Number input (kg) | `weightStr` / `weightKg` | `2..300` kg + BMI plausibility check | `BMI = weight / (h/100)^2` | `patients.weight_kg`, `patient_assessments.weight_kg` | Above-body card + Right `WEIGHT` annotation | Displayed numerically (no fake morphing) | Verified |
| Systolic / Diastolic BP | Number inputs (mmHg) | `vitals.systolicBp`, `diastolicBp` | `40..280` / `20..180`, `sys > dia` | Pediatric percentile unavailability | `systolic_bp`, `diastolic_bp` | Vital card + History | Heart + Aorta highlights (arterial only) | Verified |
| Heart Rate | Number input (bpm) | `vitals.heartRate` | `25..240` bpm (nullable) | Age-band status | `heart_rate_bpm` | Vital card + History | Heartbeat frequency in `ZAnatomyBody` | Verified |
| SpO2 | Number input (%) | `vitals.spo2` | `50..100`% (nullable) | Oxygenation status | `spo2_percent` | Vital card + History | Lung highlight + respiratory amp | Verified |
| Respiratory Rate | Number input (/min) | `vitals.respiratoryRate` | `4..60` /min (nullable) | Age-band status | `respiratory_rate` | Vital card + History | Lung breathing frequency in `ZAnatomyBody` | Verified |
| Body Temperature | Number input (°C) | `vitals.bodyTemp` | `30.0..43.0` °C (nullable) | Normothermic / Fever / Low | `body_temperature_celsius` | Vital card + History | Skin thermal surface overlay | Verified |
| Blood Glucose + Context | Number input + Select | `vitals.bloodGlucose`, `glucoseContext` | `20..700` mg/dL, `fasting\|random\|post-meal` | Context-specific thresholds | `blood_glucose`, `glucose_context` | Vital card + History | Pancreas & Liver highlights | Verified |
| Pain Score + Region | Number input + Select | `vitals.painScore`, `painRegion` | `0..10` (nullable) | Subjective scale | `pain_score`, `pain_region` | Vital card + History | Region bone/organ highlight | Verified |
