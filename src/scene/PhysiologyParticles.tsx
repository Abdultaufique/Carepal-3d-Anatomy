import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useAppStore } from '../stores/useAppStore';
import { useAnatomyAnchors } from '../utils/anatomyAnchors';
import { getSafeListeningTime } from '../utils/healthCalculators';

/**
 * Localized physiological overlays (hearing sound-wave rings at the right ear).
 * Circulating oxygen/blood dot trails were intentionally removed per medical UX specification;
 * SpO2 and cardiovascular vitals act directly on the Z-Anatomy lung, heart, and arterial meshes.
 */
export function PhysiologyParticles() {
  const { resolveRef } = useAnatomyAnchors();
  const soundWavesRef = useRef<THREE.Group>(null);
  const earPos = useMemo(() => resolveRef('ear_r'), [resolveRef]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const appState = useAppStore.getState();
    const liveVitals = appState.vitals;
    const cat = appState.activeInsightsCategory;
    const selectedKey = appState.selectedVitalKey;

    if (soundWavesRef.current) {
      const db = liveVitals.hearingDb;
      const showHearing =
        selectedKey === 'hearingDb' || cat === 'Hearing' || (!selectedKey && db >= 75);
      soundWavesRef.current.visible = showHearing;
      if (showHearing) {
        const dbNorm = Math.max(0.2, Math.min(1.6, (db - 20) / 60));
        const children = soundWavesRef.current.children;
        for (let i = 0; i < children.length; i++) {
          const waveMesh = children[i] as THREE.Mesh;
          const phase = (t * (1.2 + dbNorm * 1.6) + i * 0.33) % 1;
          waveMesh.position.x = -0.14 + phase * 0.12;
          waveMesh.scale.setScalar(0.4 + (1 - phase) * 0.9 * dbNorm);
          const mat = waveMesh.material as THREE.MeshBasicMaterial;
          mat.color.set(getSafeListeningTime(db).colorHex);
          mat.opacity = (1 - phase) * 0.85;
        }
      }
    }
  });

  return (
    <group>
      <group ref={soundWavesRef} position={[earPos.x, earPos.y, earPos.z]}>
        {[0, 1, 2].map((idx) => (
          <mesh key={idx} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.032, 0.003, 8, 24]} />
            <meshBasicMaterial color="#22C55E" transparent opacity={0.7} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
