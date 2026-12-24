# Diastolic BP Test Report (Fixed SBP = 120 mmHg, HR = 76 bpm)

| Test Case (mmHg) | Derived PP (mmHg) | Diastolic Trough Level | Coronary Perfusion Label | SVR Label |
| --- | ---: | ---: | --- | --- |
| `120/50` | `70` | `0.143` | `Reduced (Educational)` | `Low` |
| `120/60` | `60` | `0.238` | `Baseline` | `Baseline` |
| `120/80` | `40` | `0.429` | `Baseline` | `Baseline` |
| `120/90` | `30` | `0.524` | `Elevated Resistance` | `Elevated` |
| `120/100` | `20` | `0.619` | `Elevated Resistance` | `High` |
| `120/110` | `10` | `0.714` | `Elevated Resistance` | `High` |

- All 6 fixtures verified in `src/utils/anatomyFocusMaterials.test.ts` with constant `systolicPeakLevel`.
- **Browser Screenshot Limitation:** Chrome DevTools (`DevToolsActivePort`) is unavailable in this environment.
