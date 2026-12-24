# BMI Calculation Test Report

## Formula
BMI is calculated consistently across Patient Data (`computeBmi` in `src/utils/assessmentEvaluator.ts`) and Insights → Body Measurements (`calculateBmi` in `src/utils/healthCalculators.ts`) using:

`BMI = Weight (kg) / (Height (m))²`, rounded to 1 decimal place.

## Verified Test Cases (`src/utils/patientMeasurementsSync.test.ts`)
- `170 cm`, `70 kg` → `24.2`
- `170 cm`, `80 kg` → `27.7`
- `180 cm`, `80 kg` → `24.7`

## Pediatric Handling
When `age < 18` years, `BodyMeasurementsDashboard` displays an explicit educational note explaining that adult BMI thresholds do not apply directly and age-and-sex percentile charts should be used clinically.
