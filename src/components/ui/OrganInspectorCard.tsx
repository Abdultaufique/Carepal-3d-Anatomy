import { ContactShadows, Environment, Lightformer, OrbitControls, useGLTF } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { Maximize2, Minimize2 } from 'lucide-react';
import { Suspense, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFullscreen } from '../../hooks/useFullscreen';
import { ORGANS_META } from '../../utils/anatomyAnchors';
import { getByCanon, restoreNames } from '../../utils/meshNames';
import type { EvaluatedMeshOverride } from '../../utils/treatmentEngine';

useGLTF.setDecoderPath('/draco/');

export type OrganPackId =
  | 'heart'
  | 'brain'
  | 'lungs'
  | 'liver'
  | 'kidneys'
  | 'stomach'
  | 'pancreas'
  | 'intestine'
  | 'eye'
  | 'bladder'
  | 'thyroid';

function OrganInspectorMesh({
  organId,
  meshOverrides,
}: {
  organId: OrganPackId;
  meshOverrides: Record<string, EvaluatedMeshOverride>;
}) {
  const meta = ORGANS_META[organId];
  const url = `/models/organs/${meta?.file ?? `organ_${organId}.glb`}`;
  const gltf = useGLTF(url);
  const groupRef = useRef<THREE.Group>(null);

  const clonedScene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    restoreNames(clone);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    clone.position.sub(center);
    const maxDim = Math.max(size.x, size.y, size.z, 0.05);
    clone.scale.setScalar(1.0 / maxDim);

    clone.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      if (!mesh.geometry.attributes.normal) {
        mesh.geometry.computeVertexNormals();
      }
      const src = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      const bakedColor =
        src && 'color' in src && (src as THREE.MeshStandardMaterial).color
          ? (src as THREE.MeshStandardMaterial).color.clone()
          : new THREE.Color('#e0634a');

      const isTransparentEye = organId === 'eye' && /cornea|vitreous/i.test(mesh.name);
      mesh.material = new THREE.MeshPhysicalMaterial({
        color: bakedColor,
        roughness: isTransparentEye ? 0.08 : 0.34,
        metalness: 0.02,
        clearcoat: isTransparentEye ? 0.9 : 0.48,
        clearcoatRoughness: 0.22,
        sheen: isTransparentEye ? 0 : 0.25,
        sheenColor: new THREE.Color('#ffe4e6'),
        transparent: isTransparentEye,
        opacity: isTransparentEye ? 0.35 : 1,
        depthWrite: !isTransparentEye,
        side: THREE.DoubleSide,
      });
    });
    return clone;
  }, [gltf.scene, organId]);

  useFrame(({ clock }, delta) => {
    if (groupRef.current) {
      groupRef.current.position.y = Math.sin(clock.getElapsedTime() * 1.1) * 0.02 + 0.05;
    }
    const lerpAlpha = Math.min(1, delta * 8);
    clonedScene.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      const mat = mesh.material as THREE.MeshPhysicalMaterial;
      const ov = getByCanon(meshOverrides, mesh.name);
      if (ov?.emissive) {
        mat.emissive.lerp(new THREE.Color(ov.emissive), lerpAlpha);
        mat.emissiveIntensity = THREE.MathUtils.lerp(
          mat.emissiveIntensity,
          ov.emissiveIntensity ?? 0.65,
          lerpAlpha
        );
      } else {
        mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, 0, lerpAlpha);
      }
    });
  });

  return (
    <group ref={groupRef}>
      <primitive object={clonedScene} />
    </group>
  );
}

export function OrganInspectorCard({
  involvedOrgans,
  meshOverrides,
  isAfterPhase,
}: {
  involvedOrgans: OrganPackId[];
  meshOverrides: Record<string, EvaluatedMeshOverride>;
  isAfterPhase: boolean;
}) {
  const [selectedOrgan, setSelectedOrgan] = useState<OrganPackId>(
    involvedOrgans[0] ?? 'stomach'
  );
  const cardRef = useRef<HTMLDivElement>(null);
  const { isFullscreen, toggleFullscreen } = useFullscreen(cardRef);

  const activeOrgan = involvedOrgans.includes(selectedOrgan)
    ? selectedOrgan
    : involvedOrgans[0] ?? 'stomach';

  return (
    <div
      ref={cardRef}
      className={`glass-card flex flex-col overflow-hidden rounded-3xl border border-white/15 p-3 ${
        isFullscreen ? 'fixed inset-0 z-50 h-screen w-screen rounded-none bg-[#0b1018]' : ''
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
            Organ Inspector ({isAfterPhase ? 'After' : 'Before / Active'})
          </div>
          <div className="text-xs font-bold capitalize text-white">{activeOrgan}</div>
        </div>
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label="Fullscreen Organ Inspector"
          className="rounded-xl border border-white/15 bg-white/5 p-1.5 text-slate-300 hover:text-white"
        >
          {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Involved organs thumbnail strip */}
      <div className="mb-2 flex flex-wrap gap-1">
        {involvedOrgans.map((org) => (
          <button
            key={org}
            type="button"
            onClick={() => setSelectedOrgan(org)}
            className={`rounded-lg px-2 py-0.5 text-[10px] font-semibold capitalize transition ${
              activeOrgan === org
                ? 'bg-[#1E88FF] text-white'
                : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            {org}
          </button>
        ))}
      </div>

      <div className={`relative w-full overflow-hidden rounded-2xl bg-[#0b1018] ${isFullscreen ? 'flex-1' : 'h-48'}`}>
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0.65, 0.35, 1.45], fov: 38, near: 0.01, far: 25 }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            outputColorSpace: THREE.SRGBColorSpace,
          }}
        >
          <color attach="background" args={['#0b1018']} />
          <ambientLight intensity={0.45} />
          <directionalLight position={[2, 3, 2.5]} intensity={1.6} color="#fff7ed" />
          <directionalLight position={[-2, 1.5, -2]} intensity={0.8} color="#dbeafe" />
          <Environment resolution={128} environmentIntensity={0.55}>
            <Lightformer form="rect" intensity={1.8} color="#fffaf0" scale={[4, 4, 1]} position={[2, 3, 3]} />
          </Environment>
          <Suspense fallback={null}>
            <OrganInspectorMesh
              organId={activeOrgan}
              meshOverrides={meshOverrides}
            />
          </Suspense>
          <ContactShadows position={[0, -0.52, 0]} opacity={0.45} scale={2} blur={2} />
          <OrbitControls makeDefault enableZoom enablePan enableDamping dampingFactor={0.08} />
        </Canvas>
      </div>
    </div>
  );
}
