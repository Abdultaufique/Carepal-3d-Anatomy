# CarePal Patient Avatar Morph Tests (`PATIENT_AVATAR_MORPH_TESTS.md`)

## 1. Automated Unit & Geometry Tests (`src/utils/skinWeightMorph.test.ts`)
- Tested `computeWeightMorphInfluence` for **60 kg**, **75 kg**, **106 kg**, and **134 kg** at `170 cm` (`55 yrs`, `Male`):
  - `60 kg` -> `-0.108`
  - `75 kg` -> `+0.173`
  - `106 kg` -> `+0.709`
  - `134 kg` -> `+1.000`
- Tested independent regional refinement when `waistCm`, `hipCm`, or `chestCm` are provided.
- Tested `buildSkinWeightMorphTarget` on `BufferGeometry`: confirmed 3 morph targets (`abdomen_waist`, `hips_thighs`, `chest_arms`) with positive radial/anterior expansion on torso/thighs/upper-arms and `0.00000` displacement on head/face and feet.

## 2. Build, Lint & Suite Results
- `npm run build` (`tsc -b && vite build`): passed.
- `npm run lint` (`oxlint src server`): 0 warnings, 0 errors.
- `npm test` (`vitest run`): 16 test files, 57 tests passed.
- Browser screenshot capture could not run in this environment because Chrome DevTools (`DevToolsActivePort`) was unavailable.
