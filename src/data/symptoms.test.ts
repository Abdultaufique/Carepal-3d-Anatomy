import { describe, expect, it } from 'vitest';
import symptomsData from './symptoms.json';

describe('symptoms & medicines data validity', () => {
  it('contains 22 symptoms and every symptom references valid medicines', () => {
    expect(symptomsData.symptoms.length).toBe(22);
    const medIds = new Set(symptomsData.medicines.map((m) => m.id));

    for (const sym of symptomsData.symptoms) {
      expect(sym.medicineIds.length).toBeGreaterThan(0);
      for (const id of sym.medicineIds) {
        expect(medIds.has(id)).toBe(true);
      }
    }
  });

  it('ensures every medicine has onset range, cautions, and seeDoctorIf', () => {
    for (const med of symptomsData.medicines) {
      expect(med.onsetMinutes).toHaveLength(2);
      expect(med.onsetMinutes[0]).toBeLessThanOrEqual(med.onsetMinutes[1]);
      expect(med.commonCautions.length).toBeGreaterThan(0);
      expect(med.seeDoctorIf.length).toBeGreaterThan(0);
      expect(med.pathPoints.length).toBeGreaterThanOrEqual(3);
    }
  });
});
