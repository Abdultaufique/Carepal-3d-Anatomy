export type ActivityLevelLabel = 'Resting / Low' | 'Light Movement' | 'Moderate Activity' | 'Active Goal Met';

export interface ActivityMetricsSummary {
  dailySteps: number;
  dailyGoal: number;
  completionPercentage: number;
  estimatedDistanceKm: number;
  estimatedCaloriesKcal: number;
  activeMinutes: number;
  cadenceSpm: number | null;
  activityLevel: ActivityLevelLabel;
  explanation: string;
}

export function computeActivityMetrics(input: {
  dailySteps: number;
  dailyGoal: number;
  cadenceSpm: number | null;
  activeMinutes: number;
  weightKg: number;
}): ActivityMetricsSummary {
  const safeSteps = Number.isFinite(input.dailySteps) ? Math.max(0, input.dailySteps) : 0;
  const safeGoal = Number.isFinite(input.dailyGoal) ? Math.max(500, input.dailyGoal) : 8000;
  const rawPct = (safeSteps / safeGoal) * 100;
  const completionPercentage = Math.min(100, Math.max(0, Math.round(rawPct)));
  const estimatedDistanceKm = Number(((safeSteps * 0.72) / 1000).toFixed(2));
  const weightFactor = Number.isFinite(input.weightKg) && input.weightKg > 0 ? input.weightKg / 70 : 1;
  const estimatedCaloriesKcal = Math.round(safeSteps * 0.04 * weightFactor);

  let activityLevel: ActivityLevelLabel = 'Resting / Low';
  let explanation =
    'Lower daily movement recorded. Resting posture keeps lower-limb muscles and joints unloaded without implying muscle loss or organ harm.';

  if (completionPercentage >= 100) {
    activityLevel = 'Active Goal Met';
    explanation =
      'Walking involves coordinated activation of the quadriceps, hamstrings, gluteal muscles and calf muscles, together with controlled movement of the hips, knees and ankles.';
  } else if (completionPercentage >= 55) {
    activityLevel = 'Moderate Activity';
    explanation =
      'Walking involves coordinated activation of the quadriceps, hamstrings, gluteal muscles and calf muscles, together with controlled movement of the hips, knees and ankles.';
  } else if (completionPercentage >= 20) {
    activityLevel = 'Light Movement';
    explanation =
      'Light daily walking engages the hip, knee, and ankle stabilizers along with moderate quadriceps and calf activation.';
  }

  return {
    dailySteps: safeSteps,
    dailyGoal: safeGoal,
    completionPercentage,
    estimatedDistanceKm,
    estimatedCaloriesKcal,
    activeMinutes: Math.max(0, input.activeMinutes),
    cadenceSpm: input.cadenceSpm,
    activityLevel,
    explanation,
  };
}
