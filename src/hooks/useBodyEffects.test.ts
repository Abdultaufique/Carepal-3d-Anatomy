import { describe, expect, it } from 'vitest';
import { computeMeshEffects, EFFECTS_MAP, getWhatYouHearLabel } from '../data/effectsMap';
import type { VitalKey } from '../types';

const BASE_VITALS: Record<VitalKey, number> = {
  heartRate: 72,
  spo2: 98,
  systolicBp: 118,
  diastolicBp: 76,
  hrv: 54,
  bloodSugar: 96,
  bodyTemp: 36.8,
  sleepHours: 7.5,
  steps: 7850,
  urineOutput: 1.8,
  hearingDb: 52,
};

describe('effectsMap & Insights slider-to-3D material mapping', () => {
  it('updates Left ventricle emissive color and intensity when heartRate slider changes', () => {
    const low = computeMeshEffects({ ...BASE_VITALS, heartRate: 42 }, 'Heart');
    expect(low.perMesh['Left ventricle'].colorHex).toBe('#38BDF8');

    const normal = computeMeshEffects(BASE_VITALS, 'Heart');
    expect(normal.perMesh['Left ventricle'].status).toBe('normal');
    expect(normal.perMesh['Left ventricle'].colorHex).toBe('#22C55E');

    const high = computeMeshEffects({ ...BASE_VITALS, heartRate: 138 }, 'Heart');
    expect(high.perMesh['Left ventricle'].status).toBe('critical');
    expect(high.perMesh['Left ventricle'].colorHex).toBe('#EF4444');
    expect(high.perMesh['Left ventricle'].emissiveIntensity).toBeGreaterThan(
      normal.perMesh['Left ventricle'].emissiveIntensity
    );
  });

  it('updates Ascending aorta when systolicBp slider moves to high or low', () => {
    const low = computeMeshEffects({ ...BASE_VITALS, systolicBp: 85 }, 'Vitals');
    expect(low.perMesh['Ascending aorta'].colorHex).toBe('#38BDF8');

    const high = computeMeshEffects({ ...BASE_VITALS, systolicBp: 165 }, 'Vitals');
    expect(high.perMesh['Ascending aorta'].colorHex).toBe('#EF4444');
  });

  it('reacts on every mapped vital (SpO2, Temp, Sugar, Urine, Hearing, Sleep) at abnormal extremes', () => {
    const checks: { key: VitalKey; abnormalVal: number; mesh: string }[] = [
      { key: 'spo2', abnormalVal: 86, mesh: 'Superior lobe of right lung' },
      { key: 'bodyTemp', abnormalVal: 39.5, mesh: 'Skin' },
      { key: 'bloodSugar', abnormalVal: 260, mesh: 'Pancreas' },
      { key: 'urineOutput', abnormalVal: 0.4, mesh: 'Kidney.r' },
      { key: 'hearingDb', abnormalVal: 96, mesh: 'Cochlea.r' },
      { key: 'sleepHours', abnormalVal: 3.5, mesh: 'Cingulate gyrus (Posteroventral part*).l' },
    ];
    for (const c of checks) {
      expect(EFFECTS_MAP[c.key]?.organMeshNames).toContain(c.mesh);
      const normal = computeMeshEffects(BASE_VITALS);
      const extreme = computeMeshEffects({ ...BASE_VITALS, [c.key]: c.abnormalVal });
      expect(extreme.perMesh[c.mesh].emissiveIntensity).toBeGreaterThan(
        normal.perMesh[c.mesh].emissiveIntensity
      );
    }
  });

  it('maps hearingDb to descriptive "what you hear" labels', () => {
    expect(getWhatYouHearLabel(30)).toContain('Whisper');
    expect(getWhatYouHearLabel(60)).toContain('Conversation');
    expect(getWhatYouHearLabel(78)).toContain('Traffic');
    expect(getWhatYouHearLabel(95)).toContain('Concert');
  });

  it('isolates only selectedVitalKey in Focus Mode so unrelated vitals do not mix', () => {
    const focused = computeMeshEffects(
      { ...BASE_VITALS, heartRate: 140, bodyTemp: 39.5, spo2: 86 },
      'Vitals',
      'spo2'
    );
    expect(focused.perMesh['Superior lobe of right lung']).toBeDefined();
    expect(focused.perMesh['Left ventricle']).toBeUndefined();
    expect(focused.perMesh['Skin']).toBeUndefined();
    expect(focused.legendItems.length).toBe(1);
    expect(focused.legendItems[0].key).toBe('spo2');
  });

  it('maps diastolicBp to arterial/heart structures instead of inferior vena cava', () => {
    const meshes = EFFECTS_MAP.diastolicBp?.organMeshNames ?? [];
    expect(meshes).toContain('Ascending aorta');
    expect(meshes).toContain('Left ventricle');
    expect(meshes.some((m) => /vena cava/i.test(m))).toBe(false);
  });
});
