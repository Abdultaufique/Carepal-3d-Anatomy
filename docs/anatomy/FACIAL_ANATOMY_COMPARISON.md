# Male & Female Facial Anatomy Comparison (`FACIAL_ANATOMY_COMPARISON.md`)

- **Male Reference (Z-Anatomy, CC BY-SA 4.0)**: `skeleton.glb` + `mouth_throat.glb` (cranial vault, maxilla, articulated `Mandible` with TMJ pivot, bilateral teeth, nasal/zygomatic/orbital bones, tongue, pharynx, larynx, salivary glands) + `muscles.glb` + `skin.glb`.
- **Female Reference (Open Anatomy 3D, CC BY 4.0)**: `anatomy-female.glb` (`skull`, `mandible`, `teeth`, `eye_l`, `eye_r`, `tongue`, `pharynx`, `larynx`, `salivary_glands`, `neck_muscles_l/r`, `skin`).
- **Rendering Parity**: Both share `AnatomyCanvas.tsx` studio lighting, `proceduralPbrMaps.ts` (`skin` and `bone` micro-surface normal/roughness maps), and `getBoneStructureInfo` facial metadata in `OrganDetailViewer.tsx`.
- **Browser Visual Status**: Chrome DevTools (`DevToolsActivePort`) unavailable in this environment; inspect frontal, lateral, and three-quarter views in Chrome at `http://localhost:5173`.
