# Blood Pressure Visualization Test Report

| Fixture (mmHg) | Band | Urgent Warning | Pulse Amplitude | Verified In |
| --- | --- | --- | ---: | --- |
| `120/80` | `normal` | No | `0.82` | `bloodPressureSimulation.test.ts` |
| `85/55` | `low` | No (warning at `<80/50`) | `0.45` | `bloodPressureSimulation.test.ts` |
| `150/95` | `elevated` | No | `1.18` | `bloodPressureSimulation.test.ts` |
| `180/120` | `severe_high` | Yes | `1.40` | `bloodPressureSimulation.test.ts` |

- Male & Female distinct mesh override verification passed in unit tests.
- Immediate vs Long-Term distinct educational narrative verification passed in unit tests.
- **Browser Screenshot Limitation:** Chrome DevTools (`DevToolsActivePort`) is unavailable in this environment, so live browser screenshot capture could not be performed in this session.
