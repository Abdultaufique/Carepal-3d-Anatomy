import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { AnatomyCanvas } from '../scene/AnatomyCanvas';
import { PropModel } from '../scene/PropModel';
import { ZAnatomyBody } from '../scene/ZAnatomyBody';
import { useCameraStore } from '../stores/useCameraStore';
import type { AnchorRef, TreatmentScript, TreatmentShot } from '../types/treatment';
import { useAnatomyAnchors } from '../utils/anatomyAnchors';
import { MOUTH_CENTER_YUP, routeToPropKind } from '../utils/armIk';
import {
  evaluatePrecautionClip,
  evaluateTreatmentAtProgress,
} from '../utils/treatmentEngine';

interface TreatSceneProps {
  treatment: TreatmentScript;
  precautionShot?: TreatmentShot | null;
  progress: number;
  beforeAfterRatio: number;
  followCamera?: boolean;
  reducedMotion: boolean;
  quality: 'low' | 'med' | 'high';
}

function TreatmentPlayerContent({
  treatment,
  precautionShot,
  progress,
  beforeAfterRatio,
  followCamera = true,
  reducedMotion,
}: Omit<TreatSceneProps, 'quality'>) {
  const { flyTo, resetView, isInteracting } = useCameraStore();
  const { resolveRef, getAnchorPath } = useAnatomyAnchors();

  const evaluated = useMemo(
    () =>
      precautionShot
        ? evaluatePrecautionClip(precautionShot, progress)
        : evaluateTreatmentAtProgress(treatment, progress, beforeAfterRatio),
    [treatment, precautionShot, progress, beforeAfterRatio]
  );

  const propKind = useMemo(
    () => routeToPropKind(treatment.route, treatment.medicine.name),
    [treatment.route, treatment.medicine.name]
  );

  const isAtRest = progress <= 0.01 && !precautionShot;
  const isTakePhase =
    !isAtRest &&
    (evaluated.shot.id === 'take' ||
      evaluated.activeActions.has('armRaise') ||
      evaluated.activeActions.has('handToMouth') ||
      evaluated.activeActions.has('inhaleMist') ||
      evaluated.activeActions.has('eyeDrop') ||
      evaluated.activeActions.has('injectNeedle') ||
      evaluated.activeActions.has('applyGel') ||
      evaluated.activeActions.has('sublingualDissolve'));

  const sp = evaluated.shotProgress;
  const isOralTake =
    isTakePhase &&
    (treatment.route === 'oral' ||
      treatment.route === 'sublingual' ||
      treatment.route === 'syrup' ||
      evaluated.activeActions.has('handToMouth'));

  // Direct oral sequence (no hand/arm movement):
  // 0..0.14 Full body -> 0.14..0.30 Face focus -> 0.30..0.52 Mouth opens (upper/lower teeth separate)
  // -> 0.52..0.76 Tablet enters oral cavity -> 0.76..1.00 Mouth closes & swallow
  const { jawOpenRad, directPropVisible, directPropPos } = useMemo(() => {
    if (!isTakePhase) {
      return {
        jawOpenRad: 0,
        directPropVisible: false,
        directPropPos: new THREE.Vector3(0, 1.518, 0.18),
      };
    }

    const mouthPos = MOUTH_CENTER_YUP; // (0, 1.518, 0.05)

    if (sp < 0.14) {
      return {
        jawOpenRad: 0,
        directPropVisible: false,
        directPropPos: new THREE.Vector3(mouthPos.x, mouthPos.y, mouthPos.z + 0.14),
      };
    }
    if (sp < 0.30) {
      return {
        jawOpenRad: 0,
        directPropVisible: true,
        directPropPos: new THREE.Vector3(mouthPos.x, mouthPos.y, mouthPos.z + 0.13),
      };
    }
    if (sp < 0.52) {
      const openT = THREE.MathUtils.smoothstep(sp, 0.30, 0.48);
      return {
        jawOpenRad: isOralTake ? 0.36 * openT : 0,
        directPropVisible: true,
        directPropPos: new THREE.Vector3(mouthPos.x, mouthPos.y, mouthPos.z + 0.13),
      };
    }
    if (sp < 0.76) {
      const enterT = THREE.MathUtils.smoothstep(sp, 0.52, 0.74);
      const startPos = new THREE.Vector3(mouthPos.x, mouthPos.y, mouthPos.z + 0.13);
      const oralCavityPos = new THREE.Vector3(mouthPos.x, mouthPos.y - 0.008, mouthPos.z - 0.032);
      return {
        jawOpenRad: isOralTake ? 0.36 : 0,
        directPropVisible: enterT < 0.96,
        directPropPos: startPos.lerp(oralCavityPos, enterT),
      };
    }
    const closeT = THREE.MathUtils.smoothstep(sp, 0.76, 0.92);
    return {
      jawOpenRad: isOralTake ? 0.36 * (1 - closeT) : 0,
      directPropVisible: false,
      directPropPos: new THREE.Vector3(mouthPos.x, mouthPos.y - 0.01, mouthPos.z - 0.04),
    };
  }, [isTakePhase, isOralTake, sp]);

  const primaryParticle = evaluated.particles[0];
  const pathPoints = useMemo(() => {
    if (primaryParticle) {
      return getAnchorPath(primaryParticle.path);
    }
    const focus = Array.isArray(evaluated.shot.camera.focus)
      ? evaluated.shot.camera.focus[0]
      : evaluated.shot.camera.focus;
    return getAnchorPath(['mouth', focus]);
  }, [primaryParticle, evaluated.shot.camera.focus, getAnchorPath]);

  const curve = useMemo(
    () => new THREE.CatmullRomCurve3(pathPoints, false, 'catmullrom', 0.4),
    [pathPoints]
  );
  const tubeGeo = useMemo(() => new THREE.TubeGeometry(curve, 56, 0.0055, 8, false), [curve]);

  const propTravelRef = useRef<THREE.Group>(null);
  const waveRingRef = useRef<THREE.Mesh>(null);

  const camFocus = evaluated.shot.camera.focus;
  const camDist = evaluated.shot.camera.distance ?? 0.85;
  const camAngle = evaluated.shot.camera.angle ?? 'front';

  const camStageKey = isAtRest
    ? 'rest'
    : isTakePhase
      ? sp < 0.14
        ? 'take-full'
        : sp < 0.30
          ? 'take-face'
          : sp < 0.52
            ? 'take-mouth'
            : sp < 0.76
              ? 'take-oral'
              : 'take-swallow'
      : `shot-${evaluated.shot.id}-${precautionShot?.id ?? 'main'}`;

  useEffect(() => {
    if (!followCamera || isInteracting) return;

    if (camStageKey === 'rest' || camStageKey === 'take-full') {
      resetView();
      return;
    }

    if (camStageKey === 'take-face') {
      flyTo([-0.14, 1.56, 0.78], [0, 1.52, 0.04]);
      return;
    }
    if (camStageKey === 'take-mouth') {
      flyTo([-0.12, 1.525, 0.52], [0, 1.512, 0.05]);
      return;
    }
    if (camStageKey === 'take-oral') {
      flyTo([-0.08, 1.52, 0.44], [0, 1.51, 0.03]);
      return;
    }
    if (camStageKey === 'take-swallow') {
      flyTo([-0.16, 1.46, 0.68], [0, 1.44, 0.03]);
      return;
    }

    const focusRef: AnchorRef = Array.isArray(camFocus) ? camFocus[0] : camFocus;
    const targetVec = resolveRef(focusRef);

    const offset =
      camAngle === 'side'
        ? new THREE.Vector3(camDist, camDist * 0.12, camDist * 0.28)
        : camAngle === 'back'
          ? new THREE.Vector3(camDist * 0.2, camDist * 0.12, -camDist)
          : camAngle === 'top'
            ? new THREE.Vector3(0, camDist, camDist * 0.25)
            : new THREE.Vector3(camDist * 0.28, camDist * 0.1, camDist);

    flyTo(
      [
        Number((targetVec.x + offset.x).toFixed(3)),
        Number((targetVec.y + offset.y).toFixed(3)),
        Number((targetVec.z + offset.z).toFixed(3)),
      ],
      [
        Number(targetVec.x.toFixed(3)),
        Number(targetVec.y.toFixed(3)),
        Number(targetVec.z.toFixed(3)),
      ]
    );
  }, [
    camStageKey,
    camFocus,
    camDist,
    camAngle,
    followCamera,
    isInteracting,
    resolveRef,
    flyTo,
    resetView,
  ]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (propTravelRef.current && primaryParticle && !isTakePhase) {
      const u = Math.min(0.98, Math.max(0.02, evaluated.shotProgress));
      propTravelRef.current.position.copy(curve.getPointAt(u));
    }

    if (waveRingRef.current) {
      const pulse = reducedMotion ? 1 : 0.88 + Math.sin(t * 2.8) * 0.18;
      waveRingRef.current.scale.setScalar(pulse);
    }
  });

  const focusTargetVec = useMemo(() => {
    const f = Array.isArray(camFocus) ? camFocus[0] : camFocus;
    return resolveRef(f);
  }, [camFocus, resolveRef]);

  const highlightMeshes = useMemo(
    () => Object.keys(evaluated.meshOverrides),
    [evaluated.meshOverrides]
  );

  const showInBodyProp =
    !isTakePhase &&
    (evaluated.shot.id === 'swallow' || evaluated.activeActions.has('swallow'));

  return (
    <group
      onDoubleClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        const pt = e.point;
        flyTo([pt.x + 0.26, pt.y + 0.06, pt.z + 0.56], [pt.x, pt.y, pt.z]);
      }}
    >
      {/* Permanent, consistent full-body anatomy across all stages (arms stationary at sides) */}
      <ZAnatomyBody
        highlightMeshes={highlightMeshes}
        meshOverrides={evaluated.meshOverrides}
        armPose={null}
        fingerPose={null}
        jawOpenRad={jawOpenRad}
        hideSkinForArm={false}
        internalFocus={false}
        forceFullBody={true}
      />

      {/* Direct oral tablet entering the open mouth (no hand interaction) */}
      {directPropVisible && (
        <group position={directPropPos}>
          <PropModel kind={propKind} inHand />
        </group>
      )}

      {/* Real prop_*.glb sliding down Oesophagus -> Stomach during swallow */}
      {showInBodyProp && (
        <group ref={propTravelRef}>
          <PropModel kind={propKind} inHand={false} />
        </group>
      )}

      {primaryParticle && (
        <mesh geometry={tubeGeo}>
          <meshBasicMaterial color={primaryParticle.color} transparent opacity={0.22} />
        </mesh>
      )}

      {evaluated.activeActions.has('energyWave') && (
        <mesh ref={waveRingRef} position={focusTargetVec}>
          <ringGeometry args={[0.075, 0.095, 48]} />
          <meshBasicMaterial color="#22d3ee" transparent opacity={0.5} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

export function TreatScene(props: TreatSceneProps) {
  return (
    <AnatomyCanvas
      fitDependency={`${props.treatment.id}-${props.precautionShot?.id ?? 'main'}`}
      reducedMotion={props.reducedMotion}
      quality={props.quality}
    >
      <TreatmentPlayerContent {...props} />
    </AnatomyCanvas>
  );
}
