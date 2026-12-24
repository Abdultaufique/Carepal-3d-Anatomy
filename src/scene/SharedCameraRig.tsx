import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useCameraStore } from '../stores/useCameraStore';
import { useAnatomyAnchorStore } from '../utils/anatomyAnchors';

interface SharedCameraRigProps {
  /** Optional ref to the body group so Box3 auto-fits full body on load/resize */
  boundsGroupRef?: React.RefObject<THREE.Group | null>;
  /** Dependency key that triggers re-fit (e.g. sex, pose, heightCm) */
  fitDependency?: string | number;
  reducedMotion?: boolean;
}

export function SharedCameraRig({
  boundsGroupRef,
  fitDependency,
  reducedMotion = false,
}: SharedCameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera, size } = useThree();

  const {
    position,
    target,
    bounds,
    flyNonce,
    setViewportMetrics,
    setBoundsAndFit,
    setInteracting,
  } = useCameraStore();
  const loadedSystemsCount = useAnatomyAnchorStore((s) => s.loadedSystems.length);

  const animatingRef = useRef(false);
  const goalPos = useRef(new THREE.Vector3(...position));
  const goalTarget = useRef(new THREE.Vector3(...target));

  // Keep viewport FOV/aspect synced for accurate Box3 fitting
  useEffect(() => {
    const persp = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    setViewportMetrics(persp.fov || 42, aspect);
  }, [camera, size.width, size.height, setViewportMetrics]);

  // Measure Box3 of body group on load, resize, or model/pose change
  useEffect(() => {
    if (!boundsGroupRef?.current) return;
    const id = window.requestAnimationFrame(() => {
      if (!boundsGroupRef.current) return;
      const box = new THREE.Box3().setFromObject(boundsGroupRef.current);
      if (box.isEmpty()) return;
      const boxCenter = new THREE.Vector3();
      const boxSize = new THREE.Vector3();
      box.getCenter(boxCenter);
      box.getSize(boxSize);

      setBoundsAndFit(
        {
          center: [
            Number(boxCenter.x.toFixed(3)),
            Number(boxCenter.y.toFixed(3)),
            Number(boxCenter.z.toFixed(3)),
          ],
          size: [
            Number(boxSize.x.toFixed(3)),
            Number(boxSize.y.toFixed(3)),
            Number(boxSize.z.toFixed(3)),
          ],
        },
        true
      );
    });
    return () => window.cancelAnimationFrame(id);
  }, [boundsGroupRef, fitDependency, loadedSystemsCount, size.width, size.height, setBoundsAndFit]);

  // Start smooth fly-to whenever flyNonce increments
  useEffect(() => {
    goalPos.current.set(...position);
    goalTarget.current.set(...target);
    if (reducedMotion && controlsRef.current) {
      camera.position.copy(goalPos.current);
      controlsRef.current.target.copy(goalTarget.current);
      controlsRef.current.update();
      animatingRef.current = false;
    } else {
      animatingRef.current = true;
    }
  }, [flyNonce, position, target, reducedMotion, camera]);

  // Arrow-key orbit navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)
      ) {
        return;
      }
      if (!controlsRef.current) return;
      const step = 0.12;
      const offset = camera.position.clone().sub(controlsRef.current.target);
      const spherical = new THREE.Spherical().setFromVector3(offset);

      if (e.key === 'ArrowLeft') spherical.theta -= step;
      else if (e.key === 'ArrowRight') spherical.theta += step;
      else if (e.key === 'ArrowUp') spherical.phi = Math.max(0.05, spherical.phi - step * 0.7);
      else if (e.key === 'ArrowDown')
        spherical.phi = Math.min(Math.PI - 0.05, spherical.phi + step * 0.7);
      else return;

      e.preventDefault();
      animatingRef.current = false;
      offset.setFromSpherical(spherical);
      camera.position.copy(controlsRef.current.target).add(offset);
      controlsRef.current.update();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [camera]);

  // Smooth ~600ms exponential damping toward goalPos/goalTarget
  useFrame((_, delta) => {
    if (!animatingRef.current || !controlsRef.current) return;
    const t = 1 - Math.exp(-delta * 6.5);
    camera.position.lerp(goalPos.current, t);
    controlsRef.current.target.lerp(goalTarget.current, t);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(goalPos.current) < 0.01 &&
      controlsRef.current.target.distanceTo(goalTarget.current) < 0.01
    ) {
      camera.position.copy(goalPos.current);
      controlsRef.current.target.copy(goalTarget.current);
      controlsRef.current.update();
      animatingRef.current = false;
    }
  });

  const maxDist = Math.max(5.5, bounds.size[1] * 3);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableRotate
      enableZoom
      enablePan
      screenSpacePanning
      zoomToCursor
      enableDamping
      dampingFactor={0.08}
      minPolarAngle={0}
      maxPolarAngle={Math.PI}
      minDistance={0.3}
      maxDistance={maxDist}
      onStart={() => {
        animatingRef.current = false;
        setInteracting(true);
      }}
      onEnd={() => {
        setInteracting(false);
      }}
    />
  );
}
