# Female Model Comparison Report (`FEMALE_MODEL_COMPARISON_REPORT.md`)

- **Male Model (`male-adult`)**: Z-Anatomy (`CC BY-SA 4.0`), `public/models/*.glb` (unchanged).
- **Female Model (`female-adult`)**: Open Anatomy 3D (`CC BY 4.0`), `public/models/female/anatomy-female.glb` (`133` meshes, `1,168,999` triangles, all 6 systems: skin, skeleton, muscles, organs, vessels, nerves).
- **Remaining Difference**: Open Anatomy 3D groups some regional bones/muscles (e.g., `hand_l`, `hand_r`, `forearm_muscles_l`, `upper_arm_muscles_l`, `fallopian_tubes`) rather than 439 individual Z-Anatomy muscles, and does not include a separate `ear.glb` cochlea mesh.
- **Browser Visual Comparison Status**: `npm run build`, `npm run lint`, and `npm test` pass (`20` files, `70` tests). Live browser screenshots could not be captured in this environment because Chrome DevTools (`DevToolsActivePort`) was unavailable; inspect `http://localhost:5173` in Chrome to visually compare Male vs. Female side-by-side.
