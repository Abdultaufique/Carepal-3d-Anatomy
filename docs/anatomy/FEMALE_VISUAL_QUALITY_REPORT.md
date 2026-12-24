# Female Visual Quality Report

- Matched translucent external skin shell to Male benchmark (`#DFB497`, `depthWrite: false`, `opacity <= 0.16` in Internal mode, opaque `#DFB497` in External mode).
- Matched organ PBR finish (`MeshPhysicalMaterial`, `roughness: 0.32`, `clearcoat: 0.42`, `clearcoatRoughness: 0.24`, `sheen: 0.22`, `sheenColor: '#ffe4e6'`).
- Reduced `diaphragm` occlusion in Internal mode (`opacity: 0.16`, `depthWrite: false`; `0.72` in Muscles mode).
- Reduced `larynx` haze outside Respiratory preset (`opacity: 0.12`, `depthWrite: false`).
- Standardized anatomical palette via `src/data/anatomyPalette.ts` (warm rose/pink/terracotta/brown across lungs, heart, liver, stomach, pancreas, kidneys, intestines, bladder, uterus, ovaries, and fallopian tubes — no blue/purple intestinal tint).
- Verified `npm run build`, `npm run lint` (0 warnings, 0 errors), and `npm test`.
