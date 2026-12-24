import * as THREE from 'three';

export interface BodyMorphShaderUniforms {
  uAdiposity: { value: number };
  uRegionAmp: { value: Float32Array };
  uBodyInv: { value: THREE.Matrix4 };
  uHeightScale: { value: number };
}

export function createBodyMorphUniforms(): BodyMorphShaderUniforms {
  return {
    uAdiposity: { value: 0 },
    uRegionAmp: { value: new Float32Array(8) },
    uBodyInv: { value: new THREE.Matrix4() },
    uHeightScale: { value: 1 },
  };
}

export function stepBodyMorphUniforms(
  uniforms: BodyMorphShaderUniforms,
  bodyRoot: THREE.Object3D | null,
  heightScale: number,
  targetAdiposity: number,
  targetRegionAmp: readonly number[],
  delta: number
): void {
  if (bodyRoot) {
    bodyRoot.updateMatrixWorld(true);
    uniforms.uBodyInv.value.copy(bodyRoot.matrixWorld).invert();
  }
  uniforms.uHeightScale.value = heightScale;
  const alpha = 1 - Math.exp(-Math.min(delta, 0.1) * 20);
  uniforms.uAdiposity.value = THREE.MathUtils.lerp(
    uniforms.uAdiposity.value,
    targetAdiposity,
    alpha
  );
  for (let i = 0; i < 8; i += 1) {
    uniforms.uRegionAmp.value[i] = THREE.MathUtils.lerp(
      uniforms.uRegionAmp.value[i],
      targetRegionAmp[i] ?? 0,
      alpha
    );
  }
}

export type BodyMorphMode = 'full' | 'visceral' | 'none';

/**
 * Patches a Three.js MeshStandardMaterial / MeshPhysicalMaterial with CarePal's
 * body-local Gaussian vertex shader morph (`onBeforeCompile` + `customProgramCacheKey`).
 * - 'full': skin, fat layer, and muscles displace outward along surface normals
 * - 'visceral': organs, vessels, nerves shift outward in body-local XZ by ~28%
 * - 'none': skeleton, teeth, ear structures remain unchanged
 */
export function applyBodyMorphShader(
  material: THREE.Material,
  sharedUniforms: BodyMorphShaderUniforms,
  mode: BodyMorphMode,
  extraOffsetMeters = 0
): void {
  if (mode === 'none') return;

  const modeFlag = mode === 'full' ? 1.0 : 0.28;
  material.customProgramCacheKey = () => `carepal_body_morph_v10_${mode}_${extraOffsetMeters.toFixed(4)}`;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uAdiposity = sharedUniforms.uAdiposity;
    shader.uniforms.uRegionAmp = sharedUniforms.uRegionAmp;
    shader.uniforms.uBodyInv = sharedUniforms.uBodyInv;
    shader.uniforms.uHeightScale = sharedUniforms.uHeightScale;
    shader.uniforms.uMorphMode = { value: modeFlag };
    shader.uniforms.uExtraOffset = { value: extraOffsetMeters };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uAdiposity;
uniform float uRegionAmp[8];
uniform mat4 uBodyInv;
uniform float uHeightScale;
uniform float uMorphMode;
uniform float uExtraOffset;

float morphGauss(float h, float mu, float sigma) {
  float d = (h - mu) / sigma;
  return exp(-0.5 * d * d);
}`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
if (uMorphMode > 0.05) {
  vec4 morphWp = modelMatrix * vec4(transformed, 1.0);
  vec3 bp = (uBodyInv * morphWp).xyz;
  float h = clamp(bp.y / 1.70, 0.0, 1.0);
  float absX = abs(bp.x);

  // Isolate torso (|x| < 0.19) from hanging arms (|x| >= 0.19) to prevent "wings"
  float torsoMask = smoothstep(0.19, 0.13, absX);
  float gBelly = morphGauss(h, 0.58, 0.068) * torsoMask;
  float gHips = morphGauss(h, 0.52, 0.058) * torsoMask;
  float gThighs = morphGauss(h, 0.34, 0.095) * smoothstep(0.21, 0.05, absX);
  float gArm = morphGauss(h, 0.72, 0.055) * smoothstep(0.17, 0.21, absX) * smoothstep(0.30, 0.24, absX);
  float gChest = morphGauss(h, 0.72, 0.065) * torsoMask;
  float gCalves = morphGauss(h, 0.15, 0.055) * smoothstep(0.18, 0.05, absX);
  float gNeck = morphGauss(h, 0.90, 0.038) * smoothstep(0.12, 0.05, absX);
  float extremMask = smoothstep(0.03, 0.09, h) * smoothstep(0.98, 0.92, h);

  // Belly anterior/lateral bias
  float bellyBias = bp.z >= -0.02 ? 1.0 : 0.45;
  float disp = 0.0;
  disp += uRegionAmp[0] * gBelly * bellyBias;
  disp += uRegionAmp[1] * gHips;
  disp += uRegionAmp[2] * gThighs;
  disp += uRegionAmp[3] * gArm;
  disp += uRegionAmp[4] * gChest;
  disp += uRegionAmp[5] * gCalves;
  disp += uRegionAmp[6] * gNeck;
  disp = clamp((disp + uRegionAmp[7] * (1.0 - extremMask)) * extremMask, -0.025, 0.075);

  float invScale = 1.0 / max(uHeightScale, 0.5);
  if (uMorphMode > 0.5) {
    float nLen = length(objectNormal);
    vec3 nDir = nLen > 1e-4 ? objectNormal / nLen : vec3(0.0, 0.0, 1.0);
    // For muscles (mode=1.0), keep slightly inside skin; for fat/skin, extraOffset separates layers
    transformed += nDir * ((disp + uExtraOffset) * invScale);
  } else {
    // Visceral shift: outward in body-local XZ plane only (~28%)
    float xzLen = length(bp.xz);
    if (xzLen > 1e-4) {
      vec3 xzDir = vec3(bp.x / xzLen, 0.0, bp.z / xzLen);
      transformed += xzDir * (disp * uMorphMode * invScale);
    }
  }
}`
      );
  };
}
