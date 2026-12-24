# Blood Pressure Pressure-Wave Test Report

| Systolic BP (mmHg) | Diastolic BP (mmHg) | Pulse Pressure | Peak Wave Multiplier | Afterload Label |
| ---: | ---: | ---: | ---: | --- |
| `90` | `80` | `10` | `0.594` | `Baseline` |
| `120` | `80` | `40` | `0.838` | `Baseline` |
| `150` | `80` | `70` | `1.081` | `Elevated` |
| `180` | `80` | `100` | `1.325` | `High` |
| `200` | `80` | `120` | `1.488` | `High` |

- Monotonic increase verified in `src/utils/anatomyFocusMaterials.test.ts`.
- Heart rate remains strictly independent of systolic BP.
- Long-term structural changes (`LVH`, arterial remodeling, renal small-vessel damage) remain isolated in the separate `Long-Term Effects` educational scenario toggle.
