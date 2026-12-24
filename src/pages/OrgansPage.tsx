import { ContactShadows, Environment, Lightformer, OrbitControls, useGLTF } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  ArrowRight,
  Heart,
  Info,
  Maximize2,
  Minimize2,
  Search,
  Sparkles,
} from 'lucide-react';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ORGAN_SYSTEM_CARDS,
  ORGANS_CATALOG,
  type OrganCatalogItem,
  type OrganSystemTag,
} from '../data/organsCatalog';
import { useFullscreen } from '../hooks/useFullscreen';
import { useWebGLSupport } from '../hooks/useWebGLSupport';
import { ModelErrorBoundary, WebGLUnavailableCard } from '../scenes/WebGLFallback';
import { useAppStore } from '../stores/useAppStore';
import { useCameraStore } from '../stores/useCameraStore';
import { useExplorerStore } from '../stores/useExplorerStore';
import { ORGANS_META } from '../utils/anatomyAnchors';
import { canon, restoreNames } from '../utils/meshNames';

useGLTF.setDecoderPath('/draco/');

function OrganMeshStage({
  organId,
  selectedPart,
  onSelectPart,
}: {
  organId: OrganCatalogItem['id'];
  selectedPart: string | null;
  onSelectPart: (partName: string) => void;
}) {
  const meta = ORGANS_META[organId];
  const url = `/models/organs/${meta?.file ?? `organ_${organId}.glb`}`;
  const gltf = useGLTF(url);
  const groupRef = useRef<THREE.Group>(null);
  const { camera } = useThree();

  // Center the loaded organ mesh on origin and preserve baked colors
  const { centeredScene, normalizedRadius } = useMemo(() => {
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
    const targetSize = 1.05;
    const scaleFactor = targetSize / maxDim;
    clone.scale.setScalar(scaleFactor);

    clone.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      if (!mesh.geometry.attributes.normal) {
        mesh.geometry.computeVertexNormals();
      }
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      const src = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      const bakedColor =
        src && 'color' in src && (src as THREE.MeshStandardMaterial).color
          ? (src as THREE.MeshStandardMaterial).color.clone()
          : new THREE.Color('#e0634a');

      const isTransparentEye =
        organId === 'eye' && /cornea|vitreous/i.test(mesh.name);

      mesh.material = new THREE.MeshPhysicalMaterial({
        color: bakedColor,
        roughness: isTransparentEye ? 0.08 : 0.36,
        metalness: 0.02,
        clearcoat: isTransparentEye ? 0.9 : 0.45,
        clearcoatRoughness: 0.22,
        sheen: isTransparentEye ? 0 : 0.25,
        sheenColor: new THREE.Color('#ffe4e6'),
        transparent: isTransparentEye,
        opacity: isTransparentEye ? 0.35 : 1,
        depthWrite: !isTransparentEye,
        side: THREE.DoubleSide,
      });
    });

    return {
      centeredScene: clone,
      normalizedRadius: (maxDim * scaleFactor) * 0.5,
    };
  }, [gltf.scene, organId]);

  // Apply part highlight
  useEffect(() => {
    centeredScene.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      const mat = mesh.material as THREE.MeshPhysicalMaterial;
      if (selectedPart && canon(mesh.name) === canon(selectedPart)) {
        mat.emissive.set('#e0634a');
        mat.emissiveIntensity = 0.55;
      } else {
        mat.emissive.set('#000000');
        mat.emissiveIntensity = 0;
      }
      mat.needsUpdate = true;
    });
  }, [centeredScene, selectedPart]);

  // Auto-fit camera cleanly from organs_meta.json size_yup
  useEffect(() => {
    const dist = Math.max(1.7, normalizedRadius * 3.8);
    camera.position.set(dist * 0.45, dist * 0.28, dist);
    camera.lookAt(0, 0, 0);
  }, [organId, normalizedRadius, camera]);

  // Gentle idle float
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.position.y = Math.sin(t * 1.1) * 0.025 + 0.06;
  });

  return (
    <group ref={groupRef}>
      <primitive
        object={centeredScene}
        onClick={(e: { stopPropagation: () => void; object: THREE.Object3D }) => {
          e.stopPropagation();
          if (e.object.name) onSelectPart(e.object.name);
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      />
    </group>
  );
}

export function OrgansPage() {
  const { theme, setActiveTab } = useAppStore();
  const { setViewMode, setXrayAmount, selectOrganMesh } = useExplorerStore();
  const { flyTo } = useCameraStore();

  const [selectedId, setSelectedId] = useState<OrganCatalogItem['id']>('heart');
  const [query, setQuery] = useState('');
  const [systemFilter, setSystemFilter] = useState<OrganSystemTag | 'All'>('All');
  const [selectedPart, setSelectedPart] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const { isFullscreen, toggleFullscreen } = useFullscreen(stageRef);
  const webglSupported = useWebGLSupport();

  const isDark = theme === 'dark';

  const selectedOrgan = useMemo(
    () => ORGANS_CATALOG.find((o) => o.id === selectedId) ?? ORGANS_CATALOG[0],
    [selectedId]
  );

  const organMeta = ORGANS_META[selectedOrgan.id];

  const filteredOrgans = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ORGANS_CATALOG.filter((o) => {
      if (systemFilter !== 'All' && o.system !== systemFilter) return false;
      if (!q) return true;
      return (
        o.name.toLowerCase().includes(q) ||
        o.subtitle.toLowerCase().includes(q) ||
        o.system.toLowerCase().includes(q)
      );
    });
  }, [query, systemFilter]);

  const handleSelectOrgan = (id: OrganCatalogItem['id']) => {
    setSelectedId(id);
    setSelectedPart(null);
  };

  const handleSeeInBody = () => {
    const center = organMeta?.world_center_yup ?? [0, 1.1, 0];
    setViewMode('internal');
    setXrayAmount(0.45);
    selectOrganMesh(selectedOrgan.bodyMeshName, 'organs');
    setActiveTab('nurse');
    window.setTimeout(() => {
      flyTo(
        [center[0] + 0.36, center[1] + 0.08, center[2] + 0.68],
        [center[0], center[1], center[2]]
      );
    }, 120);
  };

  return (
    <div
      className={`min-h-[calc(100vh-3.5rem)] px-3 pb-24 pt-4 sm:px-6 ${
        isDark ? 'bg-[#0b1018] text-slate-100' : 'bg-[#f6efe6] text-[#2b211c]'
      }`}
    >
      <div className="mx-auto max-w-[1520px] space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <span
              className={`text-[11px] font-semibold uppercase tracking-[0.18em] ${
                isDark ? 'text-[#e0634a]' : 'text-[#c24d36]'
              }`}
            >
              Anatomy Atelier • Z-Anatomy CC BY-SA 4.0
            </span>
            <h1
              className={`mt-0.5 text-2xl font-bold tracking-tight sm:text-3xl ${
                isDark ? 'text-white' : 'text-[#1e1612]'
              }`}
              style={{ fontFamily: 'Georgia, Cambria, "Times New Roman", serif' }}
            >
              Organ Explorer
            </h1>
          </div>
          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#6e5a4f]'}`}>
            Drag to rotate • Scroll to zoom • Right-drag to pan • Click named parts
          </p>
        </div>

        {/* 3-Column Atelier Layout */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* LEFT: Organ Library */}
          <aside
            className={`flex max-h-[580px] flex-col overflow-hidden rounded-3xl border p-3 lg:col-span-3 ${
              isDark
                ? 'border-white/10 bg-[#101826]/90'
                : 'border-[#e4d5c4] bg-[#fcf8f3] shadow-sm'
            }`}
          >
            <div className="relative mb-2.5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 opacity-50" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search organs..."
                className={`w-full rounded-2xl border py-2 pl-8 pr-3 text-xs outline-none ${
                  isDark
                    ? 'border-white/10 bg-white/5 text-white placeholder:text-slate-500 focus:border-[#e0634a]'
                    : 'border-[#dfd0be] bg-white text-[#2b211c] placeholder:text-[#9c8778] focus:border-[#e0634a]'
                }`}
              />
            </div>

            <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
              {filteredOrgans.map((organ) => {
                const active = organ.id === selectedId;
                return (
                  <button
                    key={organ.id}
                    type="button"
                    onClick={() => handleSelectOrgan(organ.id)}
                    className={`flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition ${
                      active
                        ? isDark
                          ? 'border-[#e0634a]/60 bg-[#e0634a]/15 text-white'
                          : 'border-[#e0634a] bg-[#e0634a]/12 text-[#1e1612]'
                        : isDark
                          ? 'border-transparent hover:bg-white/5 text-slate-300'
                          : 'border-transparent hover:bg-[#efe4d6]/70 text-[#4a3a31]'
                    }`}
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
                      style={{ backgroundColor: organ.accent }}
                    >
                      <Heart className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold">{organ.name}</div>
                      <div
                        className={`truncate text-[10px] ${
                          isDark ? 'text-slate-400' : 'text-[#7b675b]'
                        }`}
                      >
                        {organ.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* CENTER: 3D Organ Viewer on Soft Pedestal */}
          <div className="space-y-2.5 lg:col-span-5">
            <div
              ref={stageRef}
              className={`relative h-[420px] w-full overflow-hidden rounded-3xl border sm:h-[520px] ${
                isDark
                  ? 'border-white/10 bg-[#0d1420]'
                  : 'border-[#e4d5c4] bg-gradient-to-b from-[#fbf7f2] to-[#eadccf]'
              }`}
            >
              {webglSupported ? (
                <ModelErrorBoundary fallbackTitle="Organ GLB Viewer Error">
                  <Canvas
                    shadows
                    dpr={[1, 2]}
                    camera={{ position: [0.8, 0.5, 1.9], fov: 38, near: 0.01, far: 50 }}
                    gl={{
                      antialias: true,
                      toneMapping: THREE.ACESFilmicToneMapping,
                      toneMappingExposure: 1.0,
                      outputColorSpace: THREE.SRGBColorSpace,
                    }}
                  >
                    <color attach="background" args={[isDark ? '#0d1420' : '#f4ebe0']} />
                    <ambientLight intensity={0.45} color="#fffaf5" />
                    <hemisphereLight args={['#ffffff', '#8c7a6b', 0.4]} />
                    <directionalLight position={[2.5, 4, 3]} intensity={1.7} color="#fff7ed" castShadow />
                    <directionalLight position={[-2.5, 1.8, -2]} intensity={0.75} color="#dbeafe" />

                    <Environment resolution={256} environmentIntensity={0.6}>
                      <Lightformer
                        form="rect"
                        intensity={2}
                        color="#fffaf0"
                        scale={[5, 4, 1]}
                        position={[2, 4, 3]}
                      />
                      <Lightformer
                        form="rect"
                        intensity={1.1}
                        color="#e2e8f0"
                        scale={[4, 4, 1]}
                        position={[-3, 2, -2]}
                      />
                    </Environment>

                    <Suspense fallback={null}>
                      <OrganMeshStage
                        organId={selectedOrgan.id}
                        selectedPart={selectedPart}
                        onSelectPart={setSelectedPart}
                      />
                    </Suspense>

                    {/* Soft round display pedestal */}
                    <mesh position={[0, -0.62, 0]} receiveShadow>
                      <cylinderGeometry args={[0.78, 0.84, 0.08, 48]} />
                      <meshStandardMaterial
                        color={isDark ? '#1e293b' : '#e6d8c8'}
                        roughness={0.85}
                        metalness={0.04}
                      />
                    </mesh>
                    <ContactShadows
                      position={[0, -0.578, 0]}
                      opacity={isDark ? 0.55 : 0.35}
                      scale={2.4}
                      blur={2.4}
                      far={1.6}
                    />

                    <OrbitControls
                      makeDefault
                      enableRotate
                      enableZoom
                      enablePan
                      enableDamping
                      dampingFactor={0.08}
                      minDistance={0.6}
                      maxDistance={4.2}
                    />
                  </Canvas>
                </ModelErrorBoundary>
              ) : (
                <WebGLUnavailableCard />
              )}

              {/* Fullscreen Button */}
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label="Toggle fullscreen organ view"
                className={`absolute right-3 top-3 rounded-xl border p-2 backdrop-blur-md transition ${
                  isDark
                    ? 'border-white/15 bg-black/40 text-white hover:bg-black/60'
                    : 'border-[#dfd0be] bg-white/80 text-[#2b211c] hover:bg-white'
                }`}
              >
                {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* RIGHT: Info Panel + Hotspots */}
          <aside
            className={`flex max-h-[580px] flex-col overflow-y-auto rounded-3xl border p-4 lg:col-span-4 ${
              isDark
                ? 'border-white/10 bg-[#101826]/90'
                : 'border-[#e4d5c4] bg-[#fcf8f3] shadow-sm'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#e0634a]">
                  {selectedOrgan.system} System
                </span>
                <h2
                  className="text-2xl font-bold tracking-tight"
                  style={{ fontFamily: 'Georgia, Cambria, "Times New Roman", serif' }}
                >
                  {selectedOrgan.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleSeeInBody}
                className="flex shrink-0 items-center gap-1.5 rounded-2xl bg-[#e0634a] px-3 py-2 text-[11px] font-semibold text-white shadow-sm transition hover:brightness-110"
              >
                See in the body
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <p className={`mt-2 text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-[#4a3a31]'}`}>
              {selectedOrgan.functionSummary}
            </p>

            {/* Key Facts Table */}
            <div
              className={`mt-4 divide-y rounded-2xl border text-xs ${
                isDark
                  ? 'divide-white/10 border-white/10 bg-white/5'
                  : 'divide-[#eadccf] border-[#e4d5c4] bg-white/70'
              }`}
            >
              <div className="p-2.5">
                <div className="text-[10px] font-bold uppercase opacity-60">Location</div>
                <div className="mt-0.5">{selectedOrgan.location}</div>
              </div>
              <div className="p-2.5">
                <div className="text-[10px] font-bold uppercase opacity-60">Typical Size</div>
                <div className="mt-0.5">{selectedOrgan.sizeLabel}</div>
              </div>
            </div>

            {/* Did You Know */}
            <div
              className={`mt-3 rounded-2xl border p-3 text-xs ${
                isDark
                  ? 'border-[#e0634a]/30 bg-[#e0634a]/10 text-slate-200'
                  : 'border-[#f0c7bc] bg-[#fdf1ed] text-[#4a2e27]'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-[#e0634a]">
                <Sparkles className="h-3.5 w-3.5" />
                Did you know?
              </div>
              <p className="mt-1 leading-relaxed">{selectedOrgan.didYouKnow}</p>
            </div>

            {/* Related Vitals */}
            <div className="mt-3">
              <div className="text-[10px] font-bold uppercase opacity-60">Related CarePal Vitals</div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {selectedOrgan.relatedVitals.map((v) => (
                  <span
                    key={v}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      isDark
                        ? 'border-white/15 bg-white/5 text-sky-200'
                        : 'border-[#e4d5c4] bg-white text-[#2b211c]'
                    }`}
                  >
                    {v}
                  </span>
                ))}
              </div>
            </div>

            {/* Named Part Hotspots from organs_meta.json */}
            <div className="mt-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase opacity-60">
                  Named Parts ({organMeta?.parts.length ?? 0})
                </span>
                {selectedPart && (
                  <button
                    type="button"
                    onClick={() => setSelectedPart(null)}
                    className="text-[10px] font-semibold text-[#e0634a] hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="mt-1.5 flex max-h-40 flex-wrap gap-1.5 overflow-y-auto pr-1">
                {(organMeta?.parts ?? []).slice(0, 24).map((part) => {
                  const active = selectedPart === part;
                  return (
                    <button
                      key={part}
                      type="button"
                      onClick={() => setSelectedPart(active ? null : part)}
                      className={`rounded-xl border px-2 py-1 text-[10px] font-medium transition ${
                        active
                          ? 'border-[#e0634a] bg-[#e0634a] text-white'
                          : isDark
                            ? 'border-white/10 bg-white/5 text-slate-300 hover:border-[#e0634a]/50'
                            : 'border-[#e4d5c4] bg-white text-[#4a3a31] hover:border-[#e0634a]'
                      }`}
                    >
                      {part}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 flex items-start gap-1.5 text-[10px] opacity-65">
              <Info className="mt-0.5 h-3 w-3 shrink-0" />
              <span>Educational simulation only — not medical advice or diagnosis.</span>
            </div>
          </aside>
        </div>

        {/* Bottom Strip: System Filter Cards */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {ORGAN_SYSTEM_CARDS.map((card) => {
            const active = systemFilter === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setSystemFilter(active ? 'All' : card.id)}
                className={`rounded-2xl border p-3 text-left transition ${
                  active
                    ? 'border-[#e0634a] bg-[#e0634a]/15'
                    : isDark
                      ? 'border-white/10 bg-[#101826]/80 hover:border-white/25'
                      : 'border-[#e4d5c4] bg-[#fcf8f3] hover:border-[#e0634a]/60'
                }`}
              >
                <div className="text-xs font-bold">{card.label}</div>
                <div className={`mt-0.5 text-[10px] ${isDark ? 'text-slate-400' : 'text-[#6e5a4f]'}`}>
                  {card.sampleOrgans}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
