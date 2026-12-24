# CarePal Performance Report

## Bundle & Asset Findings
- Production build (`tsc -b && vite build`) succeeds cleanly; route-level pages (`CasesPage`, `NurseAssessmentPage`, `OrgansPage`, `TreatPage`, `PatientRecordsPage`, `SelfTestPage`, `QaHarnessPage`) are lazy-loaded via `React.lazy`.
- Note: Vite reports `index-*.js` (~2.37 MB) largely due to Three.js + `@react-three/fiber` + `@react-three/drei` + `@react-three/postprocessing` and static imports of `AnatomyCanvas`/`ZAnatomyBody` across multiple subviews. Keeping a single shared `AnatomyCanvas`/`ZAnatomyBody` instance avoids duplicating Three.js geometry/textures at runtime.
- `AnatomyCanvas` clamps `dpr` by quality tier (`low: [1, 1]`, `med: [1, 1.5]`, `high: [1, 2]`).
- `ZSystemMeshLayer` reuses cloned materials and restores original `baseColor` / `opacity` in-place without reloading GLB models when entering or exiting clinical focus.
