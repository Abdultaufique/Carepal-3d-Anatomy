import { useGLTF } from '@react-three/drei';
import { Suspense, useMemo } from 'react';
import * as THREE from 'three';
import type { PropKind } from '../utils/armIk';
import { restoreNames } from '../utils/meshNames';

useGLTF.setDecoderPath('/draco/');

function PropMesh({
  kind,
  scaleFactor,
  emissiveColor,
}: {
  kind: PropKind;
  scaleFactor: number;
  emissiveColor: string;
}) {
  const gltf = useGLTF(`/models/props/prop_${kind}.glb`);
  const cloned = useMemo(() => {
    const c = gltf.scene.clone(true);
    restoreNames(c);
    c.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      const src = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      const mat =
        src && (src as THREE.MeshStandardMaterial).clone
          ? (src as THREE.MeshStandardMaterial).clone()
          : new THREE.MeshStandardMaterial({ color: '#e2e8f0' });
      mat.emissive = new THREE.Color(emissiveColor);
      mat.emissiveIntensity = 0.28;
      mesh.material = mat;
    });
    return c;
  }, [gltf.scene, emissiveColor]);

  return <primitive object={cloned} scale={scaleFactor} />;
}

export function PropModel({
  kind,
  inHand = true,
  emissiveColor = '#38bdf8',
}: {
  kind: PropKind;
  inHand?: boolean;
  emissiveColor?: string;
}) {
  // Per spec: scale props up 2.5x while in hand, 1x inside the body
  const scaleFactor = inHand ? 2.5 : 1.0;

  return (
    <Suspense fallback={null}>
      <PropMesh kind={kind} scaleFactor={scaleFactor} emissiveColor={emissiveColor} />
    </Suspense>
  );
}
