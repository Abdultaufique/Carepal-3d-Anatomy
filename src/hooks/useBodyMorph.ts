import { useMemo } from 'react';

export interface BodyMorphInput {
  heightCm: number;
  weightKg: number;
  sex?: 'male' | 'female' | 'child';
  ageYears?: number;
  waistCm?: number | null;
  hipCm?: number | null;
  chestCm?: number | null;
  bodyFatPct?: number | null;
}

export interface BodyMorphOutput {
  heightScale: number;
  rawBmi: number;
  bmi: number;
  isClamped: boolean;
  bmiCategory: 'Low BMI' | 'Typical range' | 'Higher BMI' | 'High BMI';
  bmiColorHex: string;
  estimatedBodyFatPct: number;
  adiposity: number;
  /** Target silhouette multipliers vs base model (BMI 22 = 1.00x) */
  multipliers: {
    belly: number;
    hips: number;
    thighs: number;
    upperArm: number;
    chest: number;
  };
  /** 8 region girth offsets in meters: [belly, hips, thighs, upperArm, chest, calves, neck, handsFeet] */
  regionAmp: [number, number, number, number, number, number, number, number];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Deurenberg body fat % estimate for display only:
 * BF% = 1.20 * BMI + 0.23 * age - 10.8 * sexMale - 5.4, clamped [5, 60].
 */
export function estimateBodyFatPct(
  bmi: number,
  ageYears = 24,
  sex: 'male' | 'female' | 'child' = 'male'
): number {
  const safeAge = Number.isFinite(ageYears) ? ageYears : 24;
  const sexMale = sex === 'female' ? 0 : 1;
  const bf = 1.2 * bmi + 0.23 * safeAge - 10.8 * sexMale - 5.4;
  return Number(clamp(bf, 5, 60).toFixed(1));
}

const MULTIPLIER_KNOTS = [
  { bmi: 17, belly: 0.93, hips: 0.95, thighs: 0.92, upperArm: 0.90, chest: 0.96 },
  { bmi: 22, belly: 1.00, hips: 1.00, thighs: 1.00, upperArm: 1.00, chest: 1.00 },
  { bmi: 27, belly: 1.12, hips: 1.07, thighs: 1.08, upperArm: 1.06, chest: 1.05 },
  { bmi: 32, belly: 1.24, hips: 1.14, thighs: 1.16, upperArm: 1.12, chest: 1.09 },
  { bmi: 38, belly: 1.38, hips: 1.22, thighs: 1.25, upperArm: 1.20, chest: 1.14 },
  { bmi: 45, belly: 1.52, hips: 1.30, thighs: 1.34, upperArm: 1.28, chest: 1.18 },
] as const;

function interpolateMultipliers(effectiveBmi: number) {
  const b = clamp(effectiveBmi, 15, 50);
  if (b <= MULTIPLIER_KNOTS[0].bmi) {
    const t = (b - 17) / 5;
    return {
      belly: clamp(0.93 + t * 0.07, 0.88, 1.0),
      hips: clamp(0.95 + t * 0.05, 0.90, 1.0),
      thighs: clamp(0.92 + t * 0.08, 0.86, 1.0),
      upperArm: clamp(0.90 + t * 0.10, 0.84, 1.0),
      chest: clamp(0.96 + t * 0.04, 0.92, 1.0),
    };
  }
  for (let i = 0; i < MULTIPLIER_KNOTS.length - 1; i++) {
    const k0 = MULTIPLIER_KNOTS[i];
    const k1 = MULTIPLIER_KNOTS[i + 1];
    if (b <= k1.bmi) {
      const u = (b - k0.bmi) / (k1.bmi - k0.bmi);
      return {
        belly: k0.belly + u * (k1.belly - k0.belly),
        hips: k0.hips + u * (k1.hips - k0.hips),
        thighs: k0.thighs + u * (k1.thighs - k0.thighs),
        upperArm: k0.upperArm + u * (k1.upperArm - k0.upperArm),
        chest: k0.chest + u * (k1.chest - k0.chest),
      };
    }
  }
  const last = MULTIPLIER_KNOTS[MULTIPLIER_KNOTS.length - 1];
  return {
    belly: last.belly,
    hips: last.hips,
    thighs: last.thighs,
    upperArm: last.upperArm,
    chest: last.chest,
  };
}

/**
 * Pure computation of CarePal's calibrated 3D body morph parameters.
 * Normal BMI (22.0) produces 1.00x multipliers and 0.000 m displacement (base model).
 */
export function computeBodyMorph(input: BodyMorphInput): BodyMorphOutput {
  const safeHeight = Number.isFinite(input.heightCm) ? clamp(input.heightCm, 100, 220) : 170;
  const safeWeight = Number.isFinite(input.weightKg) ? clamp(input.weightKg, 20, 250) : 70;
  const heightClamped = !Number.isFinite(input.heightCm) || input.heightCm < 100 || input.heightCm > 220;
  const weightClamped = !Number.isFinite(input.weightKg) || input.weightKg < 20 || input.weightKg > 250;

  const heightScale = Number((safeHeight / 170).toFixed(4));
  const hM = safeHeight / 100;
  const rawBmi = Number((safeWeight / (hM * hM)).toFixed(1));
  const bmi = clamp(rawBmi, 10, 70);
  const isClamped = heightClamped || weightClamped || rawBmi < 12 || rawBmi > 55;

  let bmiCategory: BodyMorphOutput['bmiCategory'] = 'Typical range';
  let bmiColorHex = '#22c55e';
  if (rawBmi < 18.5) {
    bmiCategory = 'Low BMI';
    bmiColorHex = '#3b82f6';
  } else if (rawBmi < 25) {
    bmiCategory = 'Typical range';
    bmiColorHex = '#22c55e';
  } else if (rawBmi < 30) {
    bmiCategory = 'Higher BMI';
    bmiColorHex = '#f59e0b';
  } else {
    bmiCategory = 'High BMI';
    bmiColorHex = '#ef4444';
  }

  const sex = input.sex ?? 'male';
  const age = Number.isFinite(input.ageYears) ? (input.ageYears as number) : 24;
  const estimatedBodyFatPct = estimateBodyFatPct(rawBmi, age, sex);

  // Primary adiposity from BMI; optional BF% shifts it by at most ±30%
  const bmiAdiposity = clamp((bmi - 22) / 18, -0.5, 2.0);
  let adiposity = bmiAdiposity;
  if (
    input.bodyFatPct !== undefined &&
    input.bodyFatPct !== null &&
    Number.isFinite(input.bodyFatPct) &&
    input.bodyFatPct > 0
  ) {
    const refFat = sex === 'female' ? 26 : 16;
    const bfAdiposity = clamp((input.bodyFatPct - refFat) / 19, -0.5, 2.0);
    const maxShift = Math.max(0.12, Math.abs(bmiAdiposity) * 0.3);
    const shift = clamp(bfAdiposity - bmiAdiposity, -maxShift, maxShift);
    adiposity = clamp(bmiAdiposity + shift, -0.5, 2.0);
  }

  const effectiveBmi = 22 + adiposity * 18;
  const mult = interpolateMultipliers(effectiveBmi);

  let belly = (mult.belly - 1.0) * 0.132;
  let hips = (mult.hips - 1.0) * 0.155;
  const thighs = (mult.thighs - 1.0) * 0.088;
  const upperArm = (mult.upperArm - 1.0) * 0.052;
  let chest = (mult.chest - 1.0) * 0.145;
  const calves = (mult.thighs - 1.0) * 0.032;
  const neck = (mult.chest - 1.0) * 0.045;
  const handsFeet = (mult.chest - 1.0) * 0.012;

  if (
    input.waistCm !== undefined &&
    input.waistCm !== null &&
    Number.isFinite(input.waistCm)
  ) {
    const refWaist = 80 * heightScale;
    belly = clamp((input.waistCm - refWaist) / (2 * Math.PI * 100), -0.025, 0.075);
  }
  if (
    input.hipCm !== undefined &&
    input.hipCm !== null &&
    Number.isFinite(input.hipCm)
  ) {
    const refHip = 96 * heightScale;
    hips = clamp((input.hipCm - refHip) / (2 * Math.PI * 100), -0.025, 0.070);
  }
  if (
    input.chestCm !== undefined &&
    input.chestCm !== null &&
    Number.isFinite(input.chestCm)
  ) {
    const refChest = 94 * heightScale;
    chest = clamp((input.chestCm - refChest) / (2 * Math.PI * 100), -0.02, 0.055);
  }

  return {
    heightScale,
    rawBmi,
    bmi,
    isClamped,
    bmiCategory,
    bmiColorHex,
    estimatedBodyFatPct,
    adiposity: Number(adiposity.toFixed(3)),
    multipliers: {
      belly: Number(mult.belly.toFixed(3)),
      hips: Number(mult.hips.toFixed(3)),
      thighs: Number(mult.thighs.toFixed(3)),
      upperArm: Number(mult.upperArm.toFixed(3)),
      chest: Number(mult.chest.toFixed(3)),
    },
    regionAmp: [
      Number(belly.toFixed(4)),
      Number(hips.toFixed(4)),
      Number(thighs.toFixed(4)),
      Number(upperArm.toFixed(4)),
      Number(chest.toFixed(4)),
      Number(calves.toFixed(4)),
      Number(neck.toFixed(4)),
      Number(handsFeet.toFixed(4)),
    ],
  };
}

export function useBodyMorph(input: BodyMorphInput): BodyMorphOutput {
  const { heightCm, weightKg, sex, ageYears, waistCm, hipCm, chestCm, bodyFatPct } = input;
  return useMemo(
    () =>
      computeBodyMorph({
        heightCm,
        weightKg,
        sex,
        ageYears,
        waistCm,
        hipCm,
        chestCm,
        bodyFatPct,
      }),
    [heightCm, weightKg, sex, ageYears, waistCm, hipCm, chestCm, bodyFatPct]
  );
}
