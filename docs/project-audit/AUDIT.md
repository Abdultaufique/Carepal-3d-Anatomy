# CarePal 3D — Audit & Control Matrix (`AUDIT.md`)

## 1. Root Causes Fixed (v10–v12)
1. **Calibrated morph & removal of "wings" (`src/hooks/useBodyMorph.ts`, `src/utils/bodyMorphShader.ts`)**:
   - Normal BMI (`22.0`) now produces `1.00x` multipliers (`0.000 m` displacement). At `170 cm, 64 kg` (`BMI 22.1`), all regional multipliers remain within `±2%` of the base body.
   - Fixed arm/hip "wings" by isolating `torsoMask = smoothstep(0.19, 0.13, absX)` from the hanging arms (`smoothstep(0.17, 0.21, absX) * smoothstep(0.30, 0.24, absX)`).
   - `bodyFatPct` defaults to `null` (blank), showing Deurenberg `Auto estimate: xx %` for display only; manual entry shifts `bmiAdiposity` by at most `±30%`.
2. **Subtle adipose layer (`src/scene/ZAnatomyBody.tsx`)**:
   - `External Body` shows skin-tone shell only (no amber haze).
   - `Internal` mode uses `skinOpacity = 0.09` and `AdiposeFatLayer` `opacity = 0.15` (`<= 0.18`), shown only when `adiposity > 0.05`.
3. **Real BMI vs. Scrubber & Neutral Labels (`src/components/bmi/BmiImpactPanel.tsx`, `src/components/bmi/BodyMeasurementsDashboard.tsx`, `src/utils/healthCalculators.ts`)**:
   - Top-left BMI chip always shows real BMI from height + weight (e.g. `35.3 (High BMI)` for `170 cm, 102 kg`). Scrubber shows a separate `"Preview: xx"` chip with `"Reset to my BMI"`.
   - Removed `"Obese"` / `"Obesity"` labels in favor of `Low BMI`, `Typical range`, `Higher BMI`, `High BMI`.
   - `Pregnancy` toggle hidden for male profiles; `"Reduced motion"` defaults to `prefers-reduced-motion` (`false` on standard systems).
4. **Mobile-first `100dvh` Dashboard (`src/components/bmi/BodyMeasurementsDashboard.tsx`)**:
   - Phone portrait (`360–430 px`): 56px header, `42dvh` 3D stage with right-edge camera dock, `44px` segmented tabs (`Measure | BMI & Body | Goal & Trend`), internal-scroll bottom sheet, horizontal snap-scroll category carousel, and Goal Weight + Trend Graph.

## 2. Control Verification Table (Body Measurements / BMI Dashboard)
| Control | Expected Result | Code Wiring Status | Browser Screenshot Status |
|---|---|---|---|
| Height / Weight / Temp / Sugar / Urine steppers | Updates draft value, validates inline, Save persists to store/repo | Wired (`BodyMeasurementsDashboard.tsx`) | Pending Chrome DevTools |
| Body Fat % optional input | Blank by default; shows Deurenberg auto estimate; manual entry shifts morph ≤ ±30% | Wired (`useBodyMorph.ts`) | Pending Chrome DevTools |
| BMI Scrubber (`15–45`) | Updates `Preview: xx` chip + morph without overwriting real BMI chip | Wired (`BmiImpactPanel.tsx`) | Pending Chrome DevTools |
| Asian cut-offs toggle | Switches bands to `<18.5 / 18.5–22.9 / 23–24.9 / >=25` | Wired (`bmiImpact.ts`) | Pending Chrome DevTools |
| Pregnancy toggle (female only) | Hidden for male; when ON for female, hides bands & shows adult-only message | Wired (`BmiImpactPanel.tsx`) | Pending Chrome DevTools |
| External \| Internal view toggle | Switches between opaque skin shell and `9%` skin + subtle fat rim + organs | Wired (`ZAnatomyBody.tsx`) | Pending Chrome DevTools |
| 5 Category `"Show in 3D"` buttons | Flies camera to region, plays 5s clip, updates `What this means` strip | Wired (`BmiImpactPanel.tsx`) | Pending Chrome DevTools |
| `Show goal weight` switch | Morphs between current weight & goal weight; shows `"Goal: X kg, Y kg to go"` | Wired (`BodyMeasurementsDashboard.tsx`) | Pending Chrome DevTools |
| `Slim ↔ High` compare | Split-view `clip-path` comparing BMI 18 vs BMI 35 on same camera | Wired (`BodyMeasurementsDashboard.tsx`) | Pending Chrome DevTools |
| `हिंदी` / `EN` toggle & `i` Info sheet | Translates category cards/strips; opens Sources, Disclaimer, Reduced Motion | Wired (`BmiImpactPanel.tsx`) | Pending Chrome DevTools |
| Trend graph (7D/30D & tap-to-edit) | Switches range; tapping point opens inline weight editor | Wired (`BodyMeasurementsDashboard.tsx`) | Pending Chrome DevTools |

## 3. Build, Lint & Test Status
- `npm run build`, `npm run lint`, and `npm test` pass cleanly.
- Chrome DevTools (`DevToolsActivePort`) was unavailable in this environment, so live browser screenshots at `390x844`, `360x740`, `768x1024`, and `1440x900` could not be captured here.
