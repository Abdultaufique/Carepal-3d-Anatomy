# CarePal Patient Profile Validation Report (`PATIENT_PROFILE_VALIDATION_REPORT.md`)

## Automated Test Profiles (`src/utils/assessmentEvaluator.test.ts`)
| Profile | Age | Height | Weight | Derived BMI | Plausibility Status | Applied 3D `assemblyScale` |
|---|---:|---:|---:|---:|---|---|
| Profile A | 25 yrs | 160 cm | 55 kg | 21.5 | Normal / Plausible | `0.941` (uniform assembly) |
| Profile B | 55 yrs | 175 cm | 75 kg | 24.5 | Normal / Plausible | `1.029` (uniform assembly) |
| Profile C | 55 yrs | 207 cm | 70 kg | 16.3 | Normal / Plausible | `1.218` (uniform assembly) |
| Profile D | 75 yrs | 175 cm | 100 kg | 32.7 | Normal / Plausible | `1.029` (uniform assembly) |
| Unusual Adult Case | 55 yrs | 76 cm | 146 kg | 252.8 | **Flagged Unusual** (requires explicit nurse confirmation) | `1.000` until confirmed |

## Key Validation Guarantees
- Missing vital readings remain `null` and evaluate to `Not recorded` (`unavailable`), never `0` or fabricated normal defaults.
- Adult height `< 120 cm` or `> 230 cm` and extreme BMI (`< 12` or `> 55`) trigger an explicit confirmation banner before altering the 3D avatar scale.
- SQLite CHECK constraints (`server/database/migrations/001_initial_schema.sql`) enforce the same bounds server-side.
