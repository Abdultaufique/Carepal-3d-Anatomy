# Male vs Female Visual Parity Audit (Screenshots A vs B)

## Differences Observed Directly in Reference Screenshots A (Male) & B (Female)
1. **Skin Shell Washout:**
   - **Male (`ZAnatomyBody.tsx`):** `#DFB497` warm peach-tan with `sheen: 0.42`, `opacity: 0.16`, `depthWrite: false` — internal organs and ivory bones read vividly inside a subtle translucent shell.
   - **Female (`OpenAnatomyFemaleBody.tsx` before fix):** `#D8E2EE` cool grey tint rendered on top with higher effective opacity, producing a dusty grey haze over the entire skeleton and organs.
2. **Diaphragm Obstruction:**
   - **Female before fix:** `diaphragm` was promoted to `'organs'` at `opacity: 0.72`, producing a large flat reddish-brown sheet across the front of the heart, lungs, liver, and stomach.
   - **Male:** No opaque diaphragm sheet occludes the anterior thoracic/abdominal organs.
3. **Organ PBR Finish:**
   - **Female before fix:** `clearcoat: 0.18`, `clearcoatRoughness: 0.35`, `roughness: 0.36`, no `sheen` — looked flatter and more matte than the male organs.
   - **Female after fix:** Upgraded to `roughness: 0.32`, `clearcoat: 0.42`, `clearcoatRoughness: 0.24`, `sheen: 0.22`, `sheenColor: '#ffe4e6'`.
4. **Larynx Collar:**
   - `larynx` (`24,570` tris, spanning `y=1.117..1.430`) reduced from `0.22` to `0.12` outside the Respiratory preset so the trachea reads cleanly like the male model.
5. **Alignment Status:**
   - In Reference Image B, the Option B female skeleton (`anatomy-female.glb`) is already properly aligned inside the female skin across skull, ribcage, spine, pelvis, arms, hands, femurs, knees, tibias, and feet.
   - Male model (`public/models/*.glb` and `ZAnatomyBody.tsx`) was left completely untouched.
