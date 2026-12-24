import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  buildClinicalFocusMeshOverrides,
  computeFocusCameraFromScene,
} from './ClinicalAnatomyFocusController';
import { mapClinicalFindingToAnatomy } from './ClinicalFindingMapper';

describe('Task 69: Anatomical Asset Registry, Finding Mapper & 3D Focus Controller', () => {
  it('TEST B: maps Left Distal Radius Fracture to exact Radius.l mesh (and Right Radius to FORE__Radius.r)', () => {
    const left = mapClinicalFindingToAnatomy({
      findingId: 'f-left-radius',
      originalWording: 'Left distal radius fracture',
      conditionType: 'orthopedic',
      sourceDocument: 'fracture_report.pdf',
      sourcePage: 1,
      verificationStatus: 'verified',
    });
    expect(left.canonicalConceptId).toBe('radius_left');
    expect(left.laterality).toBe('left');
    expect(left.available).toBe(true);
    expect(left.meshNames).toEqual(['Radius.l']);

    const right = mapClinicalFindingToAnatomy({
      findingId: 'f-right-radius',
      originalWording: 'Right radius fracture',
      conditionType: 'orthopedic',
      sourceDocument: 'fracture_report_r.pdf',
      sourcePage: 1,
      verificationStatus: 'verified',
    });
    expect(right.canonicalConceptId).toBe('radius_right');
    expect(right.meshNames).toEqual(['FORE__Radius.r']);
  });

  it('TEST C: maps Tooth 36 caries to exact Lower first molar tooth.l mesh', () => {
    const tooth36 = mapClinicalFindingToAnatomy({
      findingId: 'f-tooth-36',
      originalWording: 'Tooth 36 caries',
      conditionType: 'dental',
      sourceDocument: 'dental_note.png',
      sourcePage: 1,
      verificationStatus: 'verified',
    });
    expect(tooth36.canonicalConceptId).toBe('tooth_36');
    expect(tooth36.laterality).toBe('left');
    expect(tooth36.bodyRegion).toBe('head');
    expect(tooth36.available).toBe(true);
    expect(tooth36.meshNames).toEqual(['Lower first molar tooth.l']);
  });

  it('TEST D: maps Right lung opacity to right lung lobes only and keeps left lung as supporting context', () => {
    const rightLung = mapClinicalFindingToAnatomy({
      findingId: 'f-lung-r',
      originalWording: 'Right lung opacity',
      conditionType: 'respiratory',
      sourceDocument: 'chest_xray.pdf',
      sourcePage: 1,
      verificationStatus: 'verified',
    });
    expect(rightLung.canonicalConceptId).toBe('lung_right');
    expect(rightLung.laterality).toBe('right');
    expect(rightLung.meshNames).toEqual([
      'Superior lobe of right lung',
      'Middle lobe of right lung',
      'Inferior lobe of right lung',
    ]);
    expect(rightLung.supportingMeshNames).toContain('Superior lobe of left lung');
  });

  it('TEST E: flags ambiguous paired-bone laterality without guessing', () => {
    const ambiguous = mapClinicalFindingToAnatomy({
      findingId: 'f-ambig',
      originalWording: 'Distal radius fracture',
      sourceDocument: 'unclear_note.png',
      sourcePage: 1,
      verificationStatus: 'pending',
    });
    expect(ambiguous.ambiguous).toBe(true);
    expect(ambiguous.available).toBe(false);
    expect(ambiguous.meshNames).toEqual([]);
  });

  it('TEST F: reports honest unavailable state for missing 3D anatomy assets', () => {
    const missing = mapClinicalFindingToAnatomy({
      findingId: 'f-missing',
      originalWording: 'Pulp chamber cross section lesion',
      sourceDocument: 'dental_note.png',
      sourcePage: 1,
      verificationStatus: 'verified',
    });
    expect(missing.available).toBe(false);
    expect(missing.meshNames).toEqual([]);
    expect(missing.unavailableReason).toBe('Detailed 3D anatomy asset not available.');
  });

  it('computes real Three.js bounding-box camera focus and opacity overrides for loaded meshes', () => {
    const root = new THREE.Group();
    const geom = new THREE.BoxGeometry(0.06, 0.24, 0.06);
    const radiusMesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial());
    radiusMesh.name = 'Radiusl';
    radiusMesh.userData.name = 'Radius.l';
    radiusMesh.position.set(-0.32, 1.02, 0.05);
    root.add(radiusMesh);

    const pose = computeFocusCameraFromScene(root, ['Radius.l']);
    expect(pose).not.toBeNull();
    expect(pose!.matchedMeshCount).toBe(1);
    expect(pose!.target[0]).toBeCloseTo(-0.32, 2);
    expect(pose!.target[1]).toBeCloseTo(1.02, 2);

    const overrides = buildClinicalFocusMeshOverrides(['Radius.l'], ['Ulna.l']);
    expect(overrides['Radius.l'].opacity).toBe(1);
    expect(overrides['Radius.l'].emissive).toBe('#0ea5e9');
    expect(overrides['Ulna.l'].opacity).toBe(0.22);
  });
});
