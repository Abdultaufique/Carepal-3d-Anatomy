import * as THREE from 'three';
import {
  CASE_VISUAL_META,
  type CaseVisualMeta,
  getCaseById,
  SPECIAL_CASES,
} from '../data/cases';
import type { CaseStage, SpecialCaseData } from '../types';
import { ORGANS_META } from './anatomyAnchors';
import type { EvaluatedMeshOverride } from './treatmentEngine';

export interface ResolvedCaseSession {
  caseData: SpecialCaseData;
  visualMeta: CaseVisualMeta;
  safeProgress: number;
  stageIdx: number;
  currentStage: CaseStage;
  meshOverrides: Record<string, EvaluatedMeshOverride>;
  warnings: string[];
}

const FALLBACK_STAGE: CaseStage = {
  day: 1,
  title: 'Clinical Overview',
  description: 'Educational anatomical overview for this condition.',
  organHighlight: ['heart'],
  painLevel: 20,
  recoveryPercent: 50,
};

/**
 * Common, validated case initialization used by CasesPage so every clinical case
 * resolves safely without undefined stage/meta/mesh crashes.
 */
export function resolveCaseSession(
  caseId: string,
  scrubProgress: number
): ResolvedCaseSession {
  const warnings: string[] = [];
  const found = getCaseById(caseId);
  const caseData = found ?? SPECIAL_CASES[0];
  if (!found && caseId) {
    warnings.push(`Case "${caseId}" was not found; showing ${caseData.title}.`);
  }

  const rawMeta = CASE_VISUAL_META[caseData.id];
  const visualMeta = rawMeta ?? CASE_VISUAL_META['kidney-stone'];
  if (!rawMeta) {
    warnings.push(`Missing visual metadata for "${caseData.id}"; using fallback organ view.`);
  }

  if (!ORGANS_META[visualMeta.organPack]) {
    warnings.push(`Organ pack "${visualMeta.organPack}" not found in organs_meta.json.`);
  }

  const safeProgress = Number.isFinite(scrubProgress)
    ? Math.max(0, Math.min(1, scrubProgress))
    : 0;

  const stages = Array.isArray(caseData.stages) && caseData.stages.length > 0
    ? caseData.stages
    : [FALLBACK_STAGE];

  const stageIdx = Math.max(
    0,
    Math.min(stages.length - 1, Math.floor(safeProgress * stages.length))
  );
  const currentStage = stages[stageIdx] ?? FALLBACK_STAGE;

  const blend = Math.max(0, Math.min(1, (safeProgress - 0.35) / 0.5));
  const c1 = new THREE.Color(visualMeta.activeColor || '#ef4444');
  const c2 = new THREE.Color(visualMeta.calmColor || '#22c55e');
  c1.lerp(c2, blend);
  const hex = `#${c1.getHexString()}`;

  const meshOverrides: Record<string, EvaluatedMeshOverride> = {};
  for (const m of visualMeta.targetMeshes) {
    meshOverrides[m] = {
      emissive: hex,
      emissiveIntensity: 0.45 * (1 - blend * 0.5),
    };
  }

  return {
    caseData,
    visualMeta,
    safeProgress,
    stageIdx,
    currentStage,
    meshOverrides,
    warnings,
  };
}

export function validateAllCases(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const seen = new Set<string>();

  for (const c of SPECIAL_CASES) {
    if (!c.id) errors.push('Case missing id');
    if (seen.has(c.id)) errors.push(`Duplicate case id: ${c.id}`);
    seen.add(c.id);
    if (!c.title) errors.push(`Case ${c.id} missing title`);
    if (!c.category) errors.push(`Case ${c.id} missing category`);
    if (!Array.isArray(c.stages) || c.stages.length === 0) {
      errors.push(`Case ${c.id} has no stages`);
    }
    if (!Array.isArray(c.treatments) || c.treatments.length === 0) {
      errors.push(`Case ${c.id} has no treatments`);
    }
    if (!Array.isArray(c.redFlags)) {
      errors.push(`Case ${c.id} missing redFlags array`);
    }
    if (!Array.isArray(c.graphSeries) || c.graphSeries.length === 0) {
      errors.push(`Case ${c.id} missing graphSeries`);
    }
    const meta = CASE_VISUAL_META[c.id];
    if (!meta) {
      errors.push(`Case ${c.id} missing CASE_VISUAL_META entry`);
    } else {
      if (!ORGANS_META[meta.organPack]) {
        errors.push(`Case ${c.id} references unknown organPack "${meta.organPack}"`);
      }
      if (!Array.isArray(meta.targetMeshes) || meta.targetMeshes.length === 0) {
        errors.push(`Case ${c.id} has no targetMeshes`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
