import { ContactShadows, Environment, Grid, Lightformer } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { Suspense, useRef } from 'react';
import * as THREE from 'three';
import { getAnatomyModelSpec } from '../data/anatomyModelRegistry';
import type { PatientSex } from '../types';
import { useAppStore } from '../stores/useAppStore';
import { useExplorerStore } from '../stores/useExplorerStore';
import { SharedCameraRig } from './SharedCameraRig';

export interface AnatomyCanvasProps {
  /** Dependency key that triggers camera re-fit (e.g. sex, pose, caseId) */
  fitDependency?: string | number;
  /** Override reduced motion preference */
  reducedMotion?: boolean;
  /** Override render quality */
  quality?: 'low' | 'med' | 'high';
  /** Studio backdrop color */
  backgroundColor?: string;
  /** Show ground grid + contact shadow */
  showStage?: boolean;
  /** Apply patient profile scaling to children */
  applyProfileScale?: boolean;
  /** Enable subtle post-processing bloom/vignette */
  enableEffects?: boolean;
  /** Override initial camera position */
  cameraPosition?: [number, number, number];
  /** Override camera FOV */
  fov?: number;
  /** Transparent canvas background (e.g. /embed) */
  transparent?: boolean;
  /** Explicit anatomical sex override (e.g. Nurse Assessment unsaved draft) */
  anatomicalSex?: PatientSex;
  /** Optional handler to switch back to Male when female assets are missing */
  onSwitchToMale?: () => void;
  children: React.ReactNode;
}

/**
 * Single shared, physically-based studio render pipeline used by
 * Body 3D, Insights, Treat, and Cases.
 * - ACESFilmic tone mapping + sRGB output
 * - Neutral warm-white key light, cool soft rim, gentle fill (no blue statue cast)
 * - Local procedural HDRI via <Lightformer> (zero network dependency)
 * - Soft contact shadows + subtle emissive-only bloom
 */
export function AnatomyCanvas({
  fitDependency,
  reducedMotion: reducedMotionProp,
  quality: qualityProp,
  backgroundColor = '#0b1018',
  showStage = true,
  applyProfileScale: _applyProfileScale = false,
  enableEffects = true,
  cameraPosition = [0.42, 1.02, 2.75],
  fov = 40,
  transparent = false,
  anatomicalSex,
  onSwitchToMale,
  children,
}: AnatomyCanvasProps) {
  const boundsGroupRef = useRef<THREE.Group>(null);
  const { renderQuality } = useExplorerStore();
  const {
    profile,
    assessments,
    activeAssessmentId,
    setProfileSex,
    reducedMotion: storeReducedMotion,
    theme,
  } = useAppStore();
  const activeAssessment = assessments.find((a) => a.id === activeAssessmentId);
  const effectiveSex = anatomicalSex ?? activeAssessment?.sex ?? profile.sex;
  const modelSpec = getAnatomyModelSpec(effectiveSex);

  const quality = qualityProp ?? renderQuality;
  const reducedMotion = reducedMotionProp ?? storeReducedMotion;
  const dpr: [number, number] =
    quality === 'low' ? [1, 1] : quality === 'med' ? [1, 1.5] : [1, 2];

  const isLight = theme === 'light' && !transparent;
  const bg = transparent ? undefined : isLight ? '#eef2f6' : backgroundColor;

  return (
    <div className="relative h-full w-full touch-none select-none overflow-hidden">
      <Canvas
        shadows={quality !== 'low' ? 'percentage' : false}
        dpr={dpr}
        camera={{ position: cameraPosition, fov, near: 0.01, far: 100 }}
        gl={{
          antialias: quality !== 'low',
          alpha: transparent,
          preserveDrawingBuffer: true,
          logarithmicDepthBuffer: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
      >
        {bg && <color attach="background" args={[bg]} />}

        {/* Studio 3-point lighting matching OrganDetailViewer for rich, non-washed-out organ depth */}
        <ambientLight intensity={0.36} color="#f8fafc" />
        <directionalLight
          position={[2.4, 3.8, 3.2]}
          intensity={1.65}
          color="#fff7ed"
          castShadow={quality !== 'low'}
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0004}
          shadow-radius={4}
        />
        {/* Gentle cool fill from opposite front-left */}
        <directionalLight position={[-2.6, 1.8, 2.0]} intensity={0.5} color="#e2e8f0" />
        {/* Soft rim light from rear-left for anatomical silhouette separation */}
        <directionalLight position={[-2.2, 2.4, -2.8]} intensity={0.85} color="#dbeafe" />

        {/* Local procedural neutral studio HDRI (offline-safe, zero network calls) */}
        <Environment resolution={256} environmentIntensity={0.62}>
          <Lightformer
            form="rect"
            intensity={2.0}
            color="#fffaf0"
            scale={[6, 4, 1]}
            position={[2, 4, 3]}
            rotation={[Math.PI / 4, -Math.PI / 6, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.1}
            color="#f1f5f9"
            scale={[5, 4, 1]}
            position={[-4, 2.2, 1]}
            rotation={[0, Math.PI / 2, 0]}
          />
          <Lightformer
            form="ring"
            intensity={1.2}
            color="#e0f2fe"
            scale={[4, 4, 1]}
            position={[0, 3, -4]}
            rotation={[0, 0, 0]}
          />
          <Lightformer
            form="circle"
            intensity={0.7}
            color="#ffffff"
            scale={6}
            position={[0, -2, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          />
        </Environment>

        {showStage && (
          <>
            <ContactShadows
              position={[0, -0.001, 0]}
              opacity={isLight ? 0.32 : 0.55}
              scale={4}
              blur={2.4}
              far={2.2}
              color={isLight ? '#334155' : '#020617'}
            />
            <Grid
              position={[0, -0.005, 0]}
              args={[12, 12]}
              cellSize={0.25}
              cellThickness={0.45}
              cellColor={isLight ? '#cbd5e1' : '#1e293b'}
              sectionSize={1}
              sectionThickness={0.75}
              sectionColor={isLight ? '#94a3b8' : '#334155'}
              fadeDistance={6.5}
              fadeStrength={1.6}
              infiniteGrid
            />
          </>
        )}

        <Suspense fallback={null}>
          <group ref={boundsGroupRef}>
            {children}
          </group>
          {enableEffects && quality !== 'low' && (
            <EffectComposer multisampling={0}>
              <Bloom
                intensity={0.12}
                luminanceThreshold={0.96}
                luminanceSmoothing={0.2}
                mipmapBlur
              />
              <Vignette eskil={false} offset={0.28} darkness={isLight ? 0.14 : 0.32} />
            </EffectComposer>
          )}
        </Suspense>

        <SharedCameraRig
          boundsGroupRef={boundsGroupRef}
          fitDependency={`${effectiveSex}-${fitDependency ?? ''}`}
          reducedMotion={reducedMotion}
        />
      </Canvas>

      {modelSpec.completeness === 'missing' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#070E1F]/90 p-5 backdrop-blur-sm">
          <div className="max-w-md space-y-2.5 rounded-2xl border border-amber-400/35 bg-[#0B142B] p-4 text-xs text-slate-200 shadow-2xl">
            <div className="font-bold text-amber-300">
              Female 3D Anatomy Assets Not Installed
            </div>
            <p className="leading-relaxed text-slate-300">
              CarePal does not silently substitute the male model when Female is selected. Add
              validated female GLBs under <code className="text-sky-300">public/models/female/</code>:
            </p>
            <ul className="list-disc space-y-0.5 pl-4 text-[11px] text-slate-400">
              {modelSpec.missingRequiredSystems.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => {
                if (onSwitchToMale) onSwitchToMale();
                else setProfileSex('male');
              }}
              className="mt-1 w-full rounded-xl bg-[#1E88FF] py-2 font-semibold text-white hover:bg-sky-500"
            >
              Switch to Male Reference
            </button>
          </div>
        </div>
      )}

      {modelSpec.completeness === 'partial' && (
        <div className="pointer-events-none absolute bottom-14 left-3 z-10 rounded-full border border-amber-400/30 bg-[#060D1F]/85 px-2.5 py-1 text-[10px] text-amber-200 backdrop-blur-md">
          Female Reference • Partial asset coverage
        </div>
      )}
    </div>
  );
}
