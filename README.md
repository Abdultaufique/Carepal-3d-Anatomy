# CarePal 3D — Interactive Z-Anatomy & Live Vitals Visualizer

> **Educational simulation. Not medical advice.** All timelines, vital ranges, demonstration readings, and clinical case visuals are illustrative educational examples only.

CarePal 3D is an interactive medical 3D visualization platform built with **React 19, TypeScript, React Three Fiber v9, Three.js, Zustand, Recharts, and Tailwind CSS v4**, powered by the **Z-Anatomy** (CC BY-SA 4.0, based on BodyParts3D) Draco-compressed anatomical atlas.

---

## Architecture Overview

- **Shared 3D Render Pipeline**:
  - `src/scene/AnatomyCanvas.tsx` — unified R3F Canvas (`ACESFilmicToneMapping`, sRGB, `RoomEnvironment` studio lighting, `ContactShadows`, Bloom + Vignette, `SharedCameraRig` auto-fitting `public/models/meta.json`).
  - `src/scene/ZAnatomyBody.tsx` — lazy-loaded per-system Z-Anatomy renderer preserving multi-material arrays, vertex colours, texture maps, mesh baseline transforms (`basePos`, `baseRot`, `baseScale`), and `canon()`/`restoreNames()` GLTFLoader name restoration.
  - `src/components/anatomy/AnatomyLayerToolbar.tsx` — shared 13-preset anatomical layer selector (`External Body`, `Internal Organs`, `Muscles Only`, `Skeleton Only`, `Arteries Only`, `Veins Only`, `Nervous System`, `Respiratory`, `Digestive`, `Urinary`, `Reproductive`, `Full Anatomy`, `Head & Neck Detail`) + individual system and Arteries/Veins toggles.
- **3D Model Pack (`public/models/`)**:
  - Shared Y-up metric coordinate space (`meta.json`, height `1.702 m`): `organs.glb`, `skeleton.glb`, `vessels.glb`, `muscles.glb`, `nervous.glb`, `ear.glb`, `mouth_throat.glb`, `arm_right.glb` (18 `PIVOT_*` nodes for 2-bone IK + finger pinch), `repro_male.glb`, and `skin.glb` (approximate generated shell).
  - Organ Explorer packs in `public/models/organs/organ_<id>.glb` + `organs_meta.json`.
  - Medical props in `public/models/props/prop_<kind>.glb`.
  - Local Draco decoder in `public/draco/`.
- **Live Vitals & Heart Focus Mode (`InsightsPage.tsx`)**:
  - Shared `selectedVitalKey` in `useAppStore.ts` drives camera focus, single-vital mesh highlighting (`effectsMap.ts`), and the Physiological Response panel simultaneously.
  - Selecting **Heart Rate** activates **Heart Focus Mode** (isolating the 4 heart chambers, fading unrelated systems, and pumping at the entered BPM with systolic contraction and diastolic relaxation).
- **Treatment & Case Visualizers**:
  - `TreatPage.tsx` + `TreatScene.tsx`: 25 data-driven treatment scripts with 2-bone IK arm reach, finger pinch (`pinch_pose.json`), mandible hinge opening, and anchor-derived oesophagus/stomach/intestine travel.
  - `CasesPage.tsx`: 15 clinical cases including the flagship Kidney Stone urinary tract simulation.
  - `OrgansPage.tsx`: Dedicated 11-organ viewer with hotspot pins and care metrics.
- **Blender Pipeline (`blender/build_body.py`, `blender/export.py`)**:
  - Unified headless Blender script baking evaluated `MESH` and `CURVE` objects, preserving Z-Anatomy names and left/right laterality, and exporting per-system Draco GLBs + `systems.json` + `meta.json`.

---

## Development & Verification

```bash
npm install
npm run dev       # Local dev server (includes /selftest and /qa routes)
npm run build     # tsc -b && vite build
npm run lint      # oxlint src
npm test          # vitest run
```

## Attribution & Licensing
- Anatomical models derived from **Z-Anatomy** (https://www.z-anatomy.com, based on BodyParts3D), licensed under **CC BY-SA 4.0**. Derived GLBs and manifests in `public/models/` are also shared under **CC BY-SA 4.0**.
