# Female Anatomy Improvement Report (`FEMALE_ANATOMY_IMPROVEMENT_REPORT.md`)

- Upgraded `src/scene/OpenAnatomyFemaleBody.tsx` to full PBR parity with Male:
  - Applied `getProceduralPbrMaps` (`normalMap` + `roughnessMap`) to female `skin`, `muscles`, `skeleton`, and `organs`.
  - Added `AdiposeFatLayer` (`#e6c15a`, `opacity: 0.15`, `depthWrite: false`) for `internal` and `muscles` modes when `adiposity > 0.05`.
  - Preserved `enhanceMuscleTendonColors` on all 41 female muscle groups, `useBodyMorph` vertex-shader morphing, heartbeat (`heart`), breathing (`lung_l/r`), and click-to-select across all female organs (`uterus`, `ovary_l/r`, `fallopian_tubes`, `vagina`, `breast_l/r`, etc.).
