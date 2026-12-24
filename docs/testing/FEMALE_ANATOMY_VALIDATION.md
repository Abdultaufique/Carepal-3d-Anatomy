# Female Anatomy Validation (`FEMALE_ANATOMY_VALIDATION.md`)

## 1. Verified Female Structures in `public/models/female/organs.glb` & `skeleton.glb`
- **Reproductive**: `uterus@f`, `cervix@f`, `vagina@f`, `ovary.l@f`, `ovary.r@f`, `uterine-tube.l@f`, `uterine-tube.r@f`, `breast.l@f`, `breast.r@f`, `mammary-gland.l@f`, `mammary-gland.r@f`
- **Urinary**: `kidney.l@f`, `kidney.r@f`, `ureter.l@f`, `ureter.r@f`, `urinary-bladder@f`
- **Pelvis & Skeleton**: `hip-bone.l@f`, `hip-bone.r@f`, `sacrum@f`, `coccyx@f`, `femur.l@f`, `femur.r@f`, `tibia.l@f`, `tibia.r@f`, `fibula.l@f`, `fibula.r@f`, `patella.l@f`, `patella.r@f`, `cervical-vertebrae@f`, `thoracic-vertebrae@f`, `lumbar-vertebrae@f`
- **Vessels & Heart**: `heart@f`, `heart-valves@f`, `aorta@f`, `coronary-arteries@f`, `pulmonary-arteries@f`, `pulmonary-veins@f`, `inferior-vena-cava@f`, `superior-vena-cava@f`

## 2. Build, Lint, Test & Browser Verification Status
- `npm run build` (`tsc -b && vite build`): passed.
- `npm run lint` (`oxlint src server`): 0 warnings, 0 errors.
- `npm test` (`vitest run`): 20 test files, 70 tests passed.
- **Browser / Network / Screenshot Verification**: Chrome DevTools (`DevToolsActivePort`) was unavailable in this environment, so live browser Network tab and rendered Female screenshots could not be captured here.
- **Remaining Gap**: `public/models/female/muscles.glb` is missing (not included in Marrow bundle).
