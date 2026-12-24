export interface BmiResult {
  bmi: number;
  category: 'Low BMI' | 'Typical range' | 'Higher BMI' | 'High BMI';
  colorHex: string;
}

export function calculateBmi(weightKg: number, heightCm: number): BmiResult {
  const hM = Math.max(0.8, heightCm / 100);
  const bmi = Number((weightKg / (hM * hM)).toFixed(1));
  if (bmi < 18.5) return { bmi, category: 'Low BMI', colorHex: '#3b82f6' };
  if (bmi < 25) return { bmi, category: 'Typical range', colorHex: '#22c55e' };
  if (bmi < 30) return { bmi, category: 'Higher BMI', colorHex: '#f59e0b' };
  return { bmi, category: 'High BMI', colorHex: '#ef4444' };
}

export interface HearingSafeTimeResult {
  zone: 'Safe' | 'Loud' | 'Harmful';
  colorHex: string;
  safeDurationLabel: string;
}

/**
 * General WHO/NIOSH-style educational safe-listening reference (85 dB ≈ 8 hrs,
 * halving every +3 dB). Not a personalized clinical diagnosis.
 */
export function getSafeListeningTime(db: number): HearingSafeTimeResult {
  if (db < 70) {
    return { zone: 'Safe', colorHex: '#22C55E', safeDurationLabel: 'No time limit (general guidance)' };
  }
  if (db < 85) {
    return { zone: 'Loud', colorHex: '#F59E0B', safeDurationLabel: '~8–16 hrs/day max (general guidance)' };
  }
  const hours = 8 / Math.pow(2, (db - 85) / 3);
  if (hours >= 1) {
    return {
      zone: 'Harmful',
      colorHex: '#EF4444',
      safeDurationLabel: `~${hours.toFixed(1)} hrs/day (WHO/NIOSH-style reference)`,
    };
  }
  const mins = Math.max(1, Math.round(hours * 60));
  return {
    zone: 'Harmful',
    colorHex: '#EF4444',
    safeDurationLabel: `~${mins} min/day (WHO/NIOSH-style reference)`,
  };
}
