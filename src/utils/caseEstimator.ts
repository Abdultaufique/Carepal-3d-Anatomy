export type KidneyStonePresetId = 'small-hydrated' | 'small-low-water' | 'larger-stone';

export interface KidneyStonePresetComparison {
  id: KidneyStonePresetId;
  label: string;
  stoneSizeMm: number;
  waterIntakeL: number;
  illustrativeRangeLabel: string;
  flowSpeedMultiplier: number;
  illustrativePainScore: number;
  seeDoctorWarning: boolean;
  summaryNote: string;
}

export const KIDNEY_STONE_PRESETS: KidneyStonePresetComparison[] = [
  {
    id: 'small-hydrated',
    label: 'Small (<5 mm) • High Hydration',
    stoneSizeMm: 3.5,
    waterIntakeL: 2.8,
    illustrativeRangeLabel: 'Illustrative example: days to ~2 weeks',
    flowSpeedMultiplier: 1.5,
    illustrativePainScore: 42,
    seeDoctorWarning: false,
    summaryNote: 'Educational preset comparing brisk urine flow with smaller stone dimensions.',
  },
  {
    id: 'small-low-water',
    label: 'Small (<5 mm) • Low Hydration',
    stoneSizeMm: 4.5,
    waterIntakeL: 1.0,
    illustrativeRangeLabel: 'Illustrative example: ~1–3+ weeks',
    flowSpeedMultiplier: 0.75,
    illustrativePainScore: 64,
    seeDoctorWarning: false,
    summaryNote: 'Educational preset illustrating slower ureteral flow when hydration is low.',
  },
  {
    id: 'larger-stone',
    label: 'Larger (>=6 mm) • Clinical Review',
    stoneSizeMm: 7.0,
    waterIntakeL: 2.2,
    illustrativeRangeLabel: 'Illustrative example: often requires urological evaluation',
    flowSpeedMultiplier: 1.1,
    illustrativePainScore: 84,
    seeDoctorWarning: true,
    summaryNote: 'Larger stones have lower spontaneous passage rates and warrant prompt medical assessment.',
  },
];

export function getKidneyStonePreset(id: KidneyStonePresetId): KidneyStonePresetComparison {
  return (
    KIDNEY_STONE_PRESETS.find((p) => p.id === id) || KIDNEY_STONE_PRESETS[0]
  );
}
