import { Environment, Lightformer, OrbitControls, useGLTF } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { MapPin, RotateCcw, RotateCw, X } from 'lucide-react';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { getAnatomyModelSpec } from '../../data/anatomyModelRegistry';
import { getBoneStructureInfo, normalizeStructureName } from '../../data/anatomyStructureInfo';
import { resolveAnatomicalColor } from '../../data/anatomyPalette';
import { classifyMuscleRegion, isConnectiveTissueMesh } from '../../data/muscleRegistry';
import { findOrganGroupByMesh, type OrganGroupSpec } from '../../data/organGroups';
import { useAppStore } from '../../stores/useAppStore';
import { Z_SYSTEMS, type ZSystemId } from '../../stores/useExplorerStore';
import { buildCanonSet, canon, hasMesh, restoreNames } from '../../utils/meshNames';

useGLTF.setDecoderPath('/draco/');

interface OrganDetailViewerProps {
  selectedMeshName: string;
  selectedSystemId: ZSystemId | null;
  onClose: () => void;
}

interface IsolatedOrganModelProps {
  url: string;
  systemId: ZSystemId;
  targetMeshes: string[];
  detailFilter?: OrganGroupSpec['detailFilter'];
  usingDetailPack: boolean;
  resetNonce: number;
  autoRotate: boolean;
}

function matchesDetailFilter(name: string, filter: OrganGroupSpec['detailFilter']): boolean {
  if (!filter || filter === 'all') return true;
  const low = name.toLowerCase();
  if (filter === 'right') return /\.r\b|right/i.test(low);
  if (filter === 'left') return /\.l\b|left/i.test(low);
  if (filter === 'small_intestine') return /duodenum|jejunum|ileum/i.test(low);
  if (filter === 'large_intestine') return /colon|appendix|cecum|rectum/i.test(low);
  if (filter === 'stomach_only') return /stomach/i.test(low);
  if (filter === 'liver_only') return /liver|bile duct/i.test(low);
  return true;
}

function IsolatedOrganModel({
  url,
  systemId,
  targetMeshes,
  detailFilter,
  usingDetailPack,
  resetNonce,
  autoRotate,
}: IsolatedOrganModelProps) {
  const gltf = useGLTF(url, '/draco/', true);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  const { centeredGroup, fitDistance } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    restoreNames(clone);
    const targetSet = buildCanonSet(targetMeshes);

    const holder = new THREE.Group();
    const keepList: THREE.Mesh[] = [];
    const allMeshes: THREE.Mesh[] = [];

    clone.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (!m.isMesh) return;
      allMeshes.push(m);
      if (usingDetailPack) {
        if (matchesDetailFilter(m.name, detailFilter)) {
          keepList.push(m);
        }
      } else if (hasMesh(targetSet, m.name)) {
        keepList.push(m);
      }
    });

    // If detailFilter matched 0 meshes in a dedicated organ pack, fall back to all pack meshes
    const finalKeep = keepList.length > 0 ? keepList : usingDetailPack ? allMeshes : [];

    const box = new THREE.Box3();
    for (const mesh of finalKeep) {
      mesh.updateWorldMatrix(true, false);
      const cloneMat = (mt: THREE.Material) => {
        const cloned = mt.clone();
        if ('color' in cloned && cloned.color instanceof THREE.Color) {
          cloned.color.copy(resolveAnatomicalColor(mesh.name, systemId, cloned.color));
        }
        return cloned;
      };
      const detached = new THREE.Mesh(
        mesh.geometry.clone(),
        Array.isArray(mesh.material)
          ? mesh.material.map(cloneMat)
          : cloneMat(mesh.material)
      );
      detached.applyMatrix4(mesh.matrixWorld);
      if (!detached.geometry.attributes.normal) {
        detached.geometry.computeVertexNormals();
      }
      detached.castShadow = true;
      detached.receiveShadow = true;
      holder.add(detached);
      box.expandByObject(detached);
    }

    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    if (!box.isEmpty()) {
      box.getCenter(center);
      box.getSize(size);
    }
    holder.position.set(-center.x, -center.y, -center.z);

    const maxDim = Math.max(0.06, size.x, size.y, size.z);
    const dist = Math.max(0.16, maxDim * 2.15);

    const wrapper = new THREE.Group();
    wrapper.add(holder);
    return { centeredGroup: wrapper, fitDistance: dist };
  }, [gltf.scene, systemId, targetMeshes, detailFilter, usingDetailPack]);

  useEffect(() => {
    camera.position.set(fitDistance * 0.25, fitDistance * 0.14, fitDistance);
    camera.lookAt(0, 0, 0);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  }, [camera, fitDistance, resetNonce]);

  return (
    <>
      <primitive object={centeredGroup} />
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.08}
        enablePan
        autoRotate={autoRotate}
        autoRotateSpeed={1.5}
        minDistance={fitDistance * 0.35}
        maxDistance={fitDistance * 4.0}
      />
    </>
  );
}

export function OrganDetailViewer({
  selectedMeshName,
  selectedSystemId,
  onClose,
}: OrganDetailViewerProps) {
  const [autoRotate, setAutoRotate] = useState(true);
  const [resetNonce, setResetNonce] = useState(0);

  const { profile, assessments, activeAssessmentId } = useAppStore();
  const activeAssessment = assessments.find((a) => a.id === activeAssessmentId);
  const effectiveSex = activeAssessment?.sex ?? profile.sex;
  const isFemale = effectiveSex === 'female';
  const modelSpec = getAnatomyModelSpec(effectiveSex);

  const organGroup = useMemo(() => findOrganGroupByMesh(selectedMeshName), [selectedMeshName]);
  const boneInfo = useMemo(() => getBoneStructureInfo(selectedMeshName), [selectedMeshName]);
  const sysId: ZSystemId = organGroup
    ? organGroup.id === 'larynx' && !isFemale
      ? 'mouth_throat'
      : 'organs'
    : selectedSystemId ?? (boneInfo ? 'skeleton' : 'organs');
  const usingDetailPack = !isFemale && Boolean(organGroup?.detailPackUrl);
  const isMuscleSystem = sysId === 'muscles' || sysId === 'arm_right';
  const isConnective = isMuscleSystem && isConnectiveTissueMesh(selectedMeshName);
  const muscleRegion = isMuscleSystem ? classifyMuscleRegion(selectedMeshName) : null;
  const sysUrl = useMemo(() => {
    if (isFemale) {
      if (
        sysId === 'skeleton' &&
        /^(skull|mandible|teeth|sternum|pelvis|spine_cervical|spine_thoracic|spine_lumbar|(clavicle|scapula|humerus|forearm|hand|ribs|femur|patella|lower_leg|foot)_(l|r))$/i.test(
          selectedMeshName
        )
      ) {
        return '/models/female/anatomy-female.glb';
      }
      return modelSpec.systems[sysId]?.url ?? modelSpec.systems.organs.url ?? '/models/female/anatomy-female.glb';
    }
    return (
      organGroup?.detailPackUrl ??
      modelSpec.systems[sysId]?.url ??
      Z_SYSTEMS.find((s) => s.id === sysId)?.url ??
      '/models/organs.glb'
    );
  }, [isFemale, modelSpec, organGroup, selectedMeshName, sysId]);

  const targetMeshes = useMemo(
    () =>
      organGroup
        ? Array.from(
            new Set([
              ...organGroup.meshNames,
              ...(organGroup.femaleMeshNames ?? []),
              selectedMeshName,
            ])
          )
        : [selectedMeshName],
    [organGroup, selectedMeshName]
  );

  const normalizedName = useMemo(() => normalizeStructureName(selectedMeshName), [selectedMeshName]);
  const title = organGroup ? organGroup.name : boneInfo ? boneInfo.commonName : normalizedName;

  return (
    <aside
      aria-label="Organ Detail Viewer"
      className="flex h-full flex-col overflow-hidden rounded-3xl border border-[#1E88FF]/30 bg-[#081124]/95 text-slate-100 shadow-2xl"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
            {boneInfo && !organGroup
              ? `${boneInfo.category} • ${boneInfo.region}`
              : organGroup
                ? `${organGroup.region} Organ`
                : isConnective
                  ? 'Connective Tissue'
                  : muscleRegion
                    ? `Skeletal Muscle • ${muscleRegion}`
                    : `${sysId} Structure`}
          </span>
          <h2 className="text-base font-bold text-white">{title}</h2>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            title="Toggle auto-rotation"
            className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition ${
              autoRotate
                ? 'border-[#1E88FF]/50 bg-[#1E88FF]/20 text-sky-200'
                : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <RotateCw className="h-3.5 w-3.5" />
            Spin
          </button>
          <button
            type="button"
            onClick={() => setResetNonce((n) => n + 1)}
            title="Reset organ camera"
            className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Organ Detail Viewer"
            className="rounded-xl border border-white/10 bg-white/5 p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Independent 3D Organ Canvas */}
      <div className="relative h-[280px] w-full bg-[#05080F] sm:h-[320px]">
        <Canvas
          dpr={[1, 1.8]}
          camera={{ fov: 38, near: 0.005, far: 25 }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
            outputColorSpace: THREE.SRGBColorSpace,
          }}
        >
          <color attach="background" args={['#060c18']} />
          <ambientLight intensity={0.48} color="#f8fafc" />
          <directionalLight position={[1.5, 2.2, 2.0]} intensity={1.7} color="#fff7ed" />
          <directionalLight position={[-1.5, 1.0, -1.6]} intensity={0.85} color="#dbeafe" />
          <Environment resolution={128} environmentIntensity={0.65}>
            <Lightformer
              form="rect"
              intensity={2.0}
              color="#fffaf0"
              scale={[5, 4, 1]}
              position={[2, 3, 3]}
            />
            <Lightformer
              form="rect"
              intensity={1.1}
              color="#e0f2fe"
              scale={[5, 4, 1]}
              position={[-3, 1, -2]}
            />
          </Environment>

          <Suspense fallback={null}>
            <IsolatedOrganModel
              url={sysUrl}
              systemId={sysId}
              targetMeshes={targetMeshes}
              detailFilter={organGroup?.detailFilter}
              usingDetailPack={usingDetailPack}
              resetNonce={resetNonce}
              autoRotate={autoRotate}
            />
          </Suspense>
        </Canvas>

        <div className="pointer-events-none absolute bottom-2 left-3 rounded-full border border-white/10 bg-black/50 px-2.5 py-0.5 text-[10px] text-slate-300 backdrop-blur-sm">
          Drag to rotate • Scroll to zoom • Right-drag to pan
        </div>
      </div>

      {/* Anatomical Info */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
        {boneInfo && !organGroup ? (
          <>
            <p className="leading-relaxed text-slate-300">{boneInfo.summary}</p>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                  Side
                </div>
                <div className="mt-0.5 font-semibold text-white">{boneInfo.side}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                  Classification
                </div>
                <div className="mt-0.5 font-semibold text-white">{boneInfo.classification}</div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                <MapPin className="h-3 w-3" />
                Anatomical Location
              </div>
              <p className="mt-1 leading-relaxed text-slate-200">{boneInfo.location}</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                Main Function
              </div>
              <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-200">
                {boneInfo.functions.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                Articulations
              </div>
              <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-200">
                {boneInfo.articulations.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                Important Landmarks &amp; Attachments
              </div>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {boneInfo.landmarks.map((l) => (
                  <span
                    key={l}
                    className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-slate-300"
                  >
                    {l}
                  </span>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-slate-300">
                <strong className="text-slate-200">Attachments:</strong>{' '}
                {boneInfo.attachments.join(', ')}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                <strong className="text-slate-300">Relationships:</strong> {boneInfo.relationships}
              </p>
            </div>
          </>
        ) : organGroup ? (
          <>
            <p className="leading-relaxed text-slate-300">{organGroup.description}</p>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                Main Function
              </div>
              <p className="mt-1 leading-relaxed text-slate-200">{organGroup.mainFunction}</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                <MapPin className="h-3 w-3" />
                Anatomical Location
              </div>
              <p className="mt-1 leading-relaxed text-slate-200">{organGroup.location}</p>
            </div>

            {organGroup.meshNames.length > 1 && (
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Grouped Structures ({organGroup.meshNames.length})
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {organGroup.meshNames
                    .filter((n, idx, arr) => arr.findIndex((x) => canon(x) === canon(n)) === idx)
                    .map((n) => (
                      <span
                        key={n}
                        className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-slate-300"
                      >
                        {n}
                      </span>
                    ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-slate-300">
            <strong className="text-white">{normalizedName}</strong> ({sysId}). Detailed
            information unavailable for this structure.
          </div>
        )}
      </div>
    </aside>
  );
}
