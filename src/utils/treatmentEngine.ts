import * as THREE from 'three';
import type {
  AnchorRef,
  MicroIllustrationId,
  ParticleSpec,
  ShotAction,
  ShotHudChip,
  TreatmentScript,
  TreatmentShot,
} from '../types/treatment';

export interface EvaluatedMeshOverride {
  emissive?: string;
  emissiveIntensity?: number;
  color?: string;
  scale?: number;
  opacity?: number;
}

export interface EvaluatedTreatmentState {
  shot: TreatmentShot;
  shotIndex: number;
  shotProgress: number; // 0..1 within current shot
  totalDurationSec: number;
  elapsedSec: number;
  activeActions: Set<ShotAction['type']>;
  meshOverrides: Record<string, EvaluatedMeshOverride>;
  particles: ParticleSpec[];
  ghostFadeOthersTo: number | null;
  ghostKeep: AnchorRef[];
  chips: { label: string; value: string }[];
  micro: MicroIllustrationId | null;
  isAfterPhase: boolean;
}

function lerpColorHex(fromHex: string, toHex: string, t: number): string {
  const c1 = new THREE.Color(fromHex);
  const c2 = new THREE.Color(toHex);
  c1.lerp(c2, Math.max(0, Math.min(1, t)));
  return `#${c1.getHexString()}`;
}

/**
 * Pure deterministic evaluator of a TreatmentScript at normalized progress (0..1).
 * Enables exact timeline scrubbing, playback at any speed, and Before/After split comparison.
 */
export function evaluateTreatmentAtProgress(
  script: TreatmentScript,
  progress: number,
  beforeAfterRatio = 0
): EvaluatedTreatmentState {
  const p = Math.max(0, Math.min(1, progress));
  const shots = script.shots;
  const totalDurationSec = Math.max(
    1,
    shots.reduce((acc, s) => acc + s.durationSec, 0)
  );
  const elapsedSec = p * totalDurationSec;

  let acc = 0;
  let shotIndex = 0;
  let shotProgress = 0;
  for (let i = 0; i < shots.length; i++) {
    const dur = shots[i].durationSec;
    if (elapsedSec <= acc + dur || i === shots.length - 1) {
      shotIndex = i;
      shotProgress = Math.max(0, Math.min(1, (elapsedSec - acc) / Math.max(0.01, dur)));
      break;
    }
    acc += dur;
  }

  const shot = shots[shotIndex];
  const activeActions = new Set<ShotAction['type']>();
  for (const act of shot.actions ?? []) {
    const start = act.at ?? 0;
    const end = start + (act.over ?? 1);
    if (shotProgress >= start && shotProgress <= end) {
      activeActions.add(act.type);
    }
  }

  // Blend factor for Before/After comparison
  const naturalBlend = Math.max(0, Math.min(1, (p - 0.55) / 0.35));
  const blend = Math.max(beforeAfterRatio, naturalBlend);
  const isAfterPhase = blend > 0.5;

  const meshOverrides: Record<string, EvaluatedMeshOverride> = {};
  for (const eff of shot.effects ?? []) {
    const start = eff.at ?? 0;
    const span = Math.max(0.05, eff.over ?? 1 - start);
    const localT = Math.max(0, Math.min(1, (shotProgress - start) / span));
    const effectiveT = beforeAfterRatio > 0.05 ? beforeAfterRatio : localT;

    for (const meshName of eff.meshes) {
      const prev = meshOverrides[meshName] ?? {};
      if (eff.property === 'emissive' && typeof eff.from === 'string' && typeof eff.to === 'string') {
        prev.emissive = lerpColorHex(eff.from, eff.to, effectiveT);
        prev.emissiveIntensity = 0.85;
      } else if (eff.property === 'color' && typeof eff.from === 'string' && typeof eff.to === 'string') {
        prev.color = lerpColorHex(eff.from, eff.to, effectiveT);
      } else if (eff.property === 'scale' && typeof eff.from === 'number' && typeof eff.to === 'number') {
        prev.scale = THREE.MathUtils.lerp(eff.from, eff.to, effectiveT);
      } else if (eff.property === 'opacity' && typeof eff.from === 'number' && typeof eff.to === 'number') {
        prev.opacity = THREE.MathUtils.lerp(eff.from, eff.to, effectiveT);
      }
      meshOverrides[meshName] = prev;
    }
  }

  const chips = (shot.hud?.chips ?? []).map((c: ShotHudChip) => ({
    label: c.label,
    value: blend > 0.5 ? c.to : c.from,
  }));

  return {
    shot,
    shotIndex,
    shotProgress,
    totalDurationSec,
    elapsedSec,
    activeActions,
    meshOverrides,
    particles: shot.particles ?? [],
    ghostFadeOthersTo: shot.ghost ? shot.ghost.fadeOthersTo : null,
    ghostKeep: shot.ghost ? shot.ghost.keep : [],
    chips,
    micro: shot.micro ?? null,
    isAfterPhase,
  };
}

/**
 * Evaluate a single PrecautionClip (Do / Don't "Show me" 3D clip) at progress (0..1).
 */
export function evaluatePrecautionClip(clipShot: TreatmentShot, progress: number): EvaluatedTreatmentState {
  const dummyScript: TreatmentScript = {
    id: 'precaution-clip',
    title: clipShot.title,
    category: 'Precaution',
    problem: clipShot.caption,
    route: 'oral',
    medicine: {
      name: '',
      class: '',
      mechanism: '',
      onsetMin: [0, 0],
      peakMin: 0,
      durationHr: [0, 0],
      whatYouFeel: '',
      cautions: [],
      seeDoctorIf: [],
    },
    pathwayLabels: [],
    shots: [clipShot],
    graph: [],
    precautions: [],
  };
  return evaluateTreatmentAtProgress(dummyScript, progress);
}
