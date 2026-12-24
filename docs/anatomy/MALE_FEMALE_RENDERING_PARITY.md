# Male & Female Rendering Parity

Both models share the exact same **`src/scene/AnatomyCanvas.tsx`** rendering pipeline:
- **Tone Mapping:** `THREE.ACESFilmicToneMapping`, `toneMappingExposure: 1.05`, `SRGBColorSpace`
- **Lighting:** Studio 3-point lighting (`ambientLight 0.36`, warm key `1.65`, cool fill `0.50`, rim `0.85`) + local `<Environment>` with `<Lightformer>` HDRI (`environmentIntensity: 0.62`)
- **Post-processing:** Emissive-only `<Bloom intensity={0.12} luminanceThreshold={0.96} />` + subtle `<Vignette />`
- **Material Standards:** Warm `#DFB497` translucent skin (`opacity: 0.16` in Internal mode), ivory bone PBR maps (`#DDD4C1`), glossy physical organ materials (`roughness: 0.32`, `clearcoat: 0.42`, `sheen: 0.22`).
- **Camera:** Shared `SharedCameraRig` auto-fitting by `fitDependency={`${effectiveSex}-${fitDependency ?? ''}`}`.
