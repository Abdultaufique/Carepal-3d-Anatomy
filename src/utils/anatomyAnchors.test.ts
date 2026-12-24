import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import systemsJson from '../../public/models/systems.json';
import { EFFECTS_MAP } from '../data/effectsMap';
import {
  buildMedicineJourneyPath,
  buildUrinaryStonePath,
  computeMeshAnchor,
  ORGANS_META,
} from './anatomyAnchors';

describe('anatomyAnchors', () => {
  it('contains world_center_yup and size_yup for all 11 organ GLBs', () => {
    const required = [
      'heart',
      'brain',
      'lungs',
      'liver',
      'kidneys',
      'stomach',
      'pancreas',
      'intestine',
      'eye',
      'bladder',
      'thyroid',
    ];
    for (const id of required) {
      expect(ORGANS_META[id]).toBeDefined();
      expect(ORGANS_META[id].world_center_yup).toHaveLength(3);
      expect(ORGANS_META[id].size_yup).toHaveLength(3);
    }
    // Heart center should match real Z-Anatomy meta (~1.326m)
    expect(ORGANS_META.heart.world_center_yup[1]).toBeCloseTo(1.326, 2);
  });

  it('builds a strictly descending kidney-stone path from kidney to exit', () => {
    const path = buildUrinaryStonePath({}, 'male');
    expect(path.length).toBeGreaterThanOrEqual(4);
    for (let i = 1; i < path.length; i++) {
      expect(path[i].y).toBeLessThanOrEqual(path[i - 1].y);
    }
  });

  it('computes centroid and centerline from a BufferGeometry mesh', () => {
    const geo = new THREE.CylinderGeometry(0.01, 0.01, 0.2, 8, 6);
    const mesh = new THREE.Mesh(geo);
    mesh.name = 'Ureter.r';
    mesh.position.set(0.04, 1.0, 0.0);
    const anchor = computeMeshAnchor(mesh, 5);
    expect(anchor.name).toBe('Ureter.r');
    expect(anchor.centroid[0]).toBeCloseTo(0.04, 2);
    expect(anchor.centroid[1]).toBeCloseTo(1.0, 2);
    expect(anchor.centerline.length).toBeGreaterThanOrEqual(3);
    expect(anchor.centerline[0][1]).toBeGreaterThan(anchor.centerline[anchor.centerline.length - 1][1]);
  });

  it('builds medicine journey paths from symbolic stage names', () => {
    const pts = buildMedicineJourneyPath({}, ['mouth', 'esophagus', 'stomach', 'target:brain']);
    expect(pts.length).toBeGreaterThanOrEqual(4);
  });

  it('maps every EFFECTS_MAP mesh name to an existing mesh in systems.json', () => {
    const allMeshes = new Set(Object.values(systemsJson).flat());
    const missing: string[] = [];
    for (const [metric, spec] of Object.entries(EFFECTS_MAP)) {
      if (!spec) continue;
      for (const meshName of spec.organMeshNames) {
        if (!allMeshes.has(meshName)) {
          missing.push(`${metric}:${meshName}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });
});
