import rangesData from '../data/ranges.json';
import type { OrganId, VitalKey, VitalRangeConfig, VitalStatus } from '../types';

export const VITAL_CONFIGS = rangesData.vitals as VitalRangeConfig[];

export const STATUS_COLORS: Record<
  VitalStatus,
  { hex: string; textClass: string; bgClass: string; borderClass: string; label: string }
> = {
  low: {
    hex: '#38BDF8',
    textClass: 'text-sky-400',
    bgClass: 'bg-sky-500/15',
    borderClass: 'border-sky-400/40',
    label: 'Low',
  },
  normal: {
    hex: '#22C55E',
    textClass: 'text-emerald-400',
    bgClass: 'bg-emerald-500/15',
    borderClass: 'border-emerald-400/40',
    label: 'Normal',
  },
  borderline: {
    hex: '#F59E0B',
    textClass: 'text-amber-400',
    bgClass: 'bg-amber-500/15',
    borderClass: 'border-amber-400/40',
    label: 'Borderline',
  },
  critical: {
    hex: '#EF4444',
    textClass: 'text-rose-400',
    bgClass: 'bg-rose-500/15',
    borderClass: 'border-rose-500/50',
    label: 'High / Critical',
  },
};

export function evaluateVitalStatus(value: number, config: VitalRangeConfig): VitalStatus {
  if (value < config.normalMin) {
    return value <= config.lowThreshold ? 'low' : 'borderline';
  }
  if (value <= config.normalMax) {
    return 'normal';
  }
  if (value <= config.borderlineMax) {
    return 'borderline';
  }
  return 'critical';
}

export function getVitalConfig(key: VitalKey): VitalRangeConfig {
  const found = VITAL_CONFIGS.find((v) => v.key === key);
  if (!found) {
    throw new Error(`Unknown vital key: ${key}`);
  }
  return found;
}

const STATUS_SEVERITY: Record<VitalStatus, number> = {
  normal: 0,
  low: 1,
  borderline: 2,
  critical: 3,
};

export function getOrganWorstStatus(
  organId: OrganId,
  vitals: Record<VitalKey, number>
): VitalStatus {
  let worst: VitalStatus = 'normal';
  for (const cfg of VITAL_CONFIGS) {
    if (cfg.linkedOrgans.includes(organId)) {
      const status = evaluateVitalStatus(vitals[cfg.key], cfg);
      if (STATUS_SEVERITY[status] > STATUS_SEVERITY[worst]) {
        worst = status;
      }
    }
  }
  return worst;
}
