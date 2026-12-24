# Female Organ Reconstruction Report

## Key Improvements Completed
1. **Diaphragm Integration & Inspection:**
   - Promoted `diaphragm` (`6,852` tris, `y=+1.106`) from the `muscles` group into `'organs'` rendering inside [OpenAnatomyFemaleBody.tsx](src/scene/OpenAnatomyFemaleBody.tsx) with `#B85D58` (`opacity=0.72`).
   - Added `diaphragm` to [organGroups.ts](src/data/organGroups.ts) and [anatomyRegistry.ts](src/data/anatomyRegistry.ts) so clicking it in Internal Anatomy opens its full anatomical record in `OrganDetailViewer`.
2. **Thoracic Clarity & Artifact Mitigation:**
   - Identified `larynx` (`24,570` tris, `scale=0.156`, `y=1.117..1.430`) as the oversized anterior mesh overlapping the trachea and heart; rendered semi-translucent (`0.22`) outside the Respiratory preset.
   - Scoped `breast_l` / `breast_r` (`39,826` / `39,736` tris) to the `reproductive` preset (and External/Muscles modes) so the lungs and heart remain unobstructed.
3. **Neutral Translucent Skin Shell:**
   - Replaced murky olive-brown translucent tint with neutral `#D8E2EE` when `skinOpacity < 0.95` while retaining `#DFB497` opaque skin in External Body mode.
4. **Remaining Source Limitations:**
   - Individual lung lobes, rectum (inside `colon`), cervix (inside `uterus`), and duodenum/jejunum/ileum (inside `small_intestine`) are grouped meshes in `anatomy-female.glb`.
   - `breast_l` source translation is `x=-0.038` in `anatomy-female.glb` (documented, not artificially mirrored).
5. **Verification:**
   - `npm run build`, `npm run lint`, and `npm test` executed after edits.
   - Chrome DevTools (`DevToolsActivePort`) is unavailable in this environment, so live browser screenshots could not be captured.
