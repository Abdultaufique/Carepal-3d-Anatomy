import { Html, Line } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useState } from 'react';
import * as THREE from 'three';

interface HeightMeasurementGuideProps {
  heightCm: number;
  scale: number;
}

/**
 * 3D crown-to-sole vertical height guide + above-head label.
 * Automatically scales with the unified anatomy root and hides in close-up views.
 */
export function HeightMeasurementGuide({ heightCm, scale }: HeightMeasurementGuideProps) {
  const { camera } = useThree();
  const [visible, setVisible] = useState(true);

  useFrame(() => {
    const center = new THREE.Vector3(0, 0.85 * scale, 0);
    const dist = camera.position.distanceTo(center);
    const next = dist >= 1.35;
    if (next !== visible) setVisible(next);
  });

  if (!visible) return null;

  const minY = 0.02 * scale;
  const maxY = 1.7 * scale;
  const guideX = -0.36 * scale;
  const tickW = 0.045 * scale;

  return (
    <group>
      {/* Subtle vertical crown-to-sole guide offset beside the body */}
      <Line
        points={[
          [guideX, minY, 0],
          [guideX, maxY, 0],
        ]}
        color="#38bdf8"
        lineWidth={1.2}
        transparent
        opacity={0.65}
      />
      {/* Top crown tick */}
      <Line
        points={[
          [guideX - tickW * 0.5, maxY, 0],
          [guideX + tickW * 1.6, maxY, 0],
        ]}
        color="#38bdf8"
        lineWidth={1.2}
        transparent
        opacity={0.75}
      />
      {/* Bottom sole tick */}
      <Line
        points={[
          [guideX - tickW * 0.5, minY, 0],
          [guideX + tickW * 1.6, minY, 0],
        ]}
        color="#38bdf8"
        lineWidth={1.2}
        transparent
        opacity={0.75}
      />

      {/* Height label above head */}
      <Html position={[0, maxY + 0.09 * scale, 0]} center distanceFactor={2.6} zIndexRange={[10, 0]}>
        <div className="pointer-events-none whitespace-nowrap rounded-xl border border-sky-400/40 bg-[#060D1F]/90 px-2.5 py-1 text-[11px] font-bold tracking-wide text-sky-200 shadow-lg backdrop-blur-md">
          HEIGHT: {heightCm} cm
        </div>
      </Html>
    </group>
  );
}
