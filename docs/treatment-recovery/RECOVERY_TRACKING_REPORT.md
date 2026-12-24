# Recovery Tracking Report

## Recovery Dashboard (`ClinicalCaseDetailView.tsx` — Recovery Tab)
- Separates `observed_improvement`, `clinician_assessed`, and `educational_simulated` entries.
- When `planned_recovery_days` and `treatment_start_date` are documented in a verified record, calculates **Planned**, **Elapsed**, and **Remaining** days and labels them as a **Documented Treatment Plan (Not a guaranteed healing prediction)** with the source filename.
- When no validated quantitative recovery metric exists, displays: `"Recovery percentage not available — insufficient verified measurements."`
