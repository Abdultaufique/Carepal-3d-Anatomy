import { useState } from 'react';

function detectWebGL(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function useWebGLSupport(): boolean {
  const [supported] = useState<boolean>(detectWebGL);
  return supported;
}
