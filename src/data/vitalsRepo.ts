import type { VitalHistoryPoint, VitalKey } from '../types';

export interface VitalsRepository {
  loadVitals: () => Record<VitalKey, number> | null;
  saveVitals: (vitals: Record<VitalKey, number>) => void;
  loadHistory: () => Record<VitalKey, VitalHistoryPoint[]> | null;
  saveHistory: (history: Record<VitalKey, VitalHistoryPoint[]>) => void;
}

const VITALS_KEY = 'carepal_vitals_v3';
const HISTORY_KEY = 'carepal_history_v3';

/**
 * LocalStorage-backed repository that can be swapped for CarePal REST/GraphQL API calls.
 */
export const localVitalsRepo: VitalsRepository = {
  loadVitals() {
    try {
      const raw = localStorage.getItem(VITALS_KEY);
      return raw ? (JSON.parse(raw) as Record<VitalKey, number>) : null;
    } catch {
      return null;
    }
  },
  saveVitals(vitals) {
    try {
      localStorage.setItem(VITALS_KEY, JSON.stringify(vitals));
    } catch {
      // Ignore storage quota errors
    }
  },
  loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? (JSON.parse(raw) as Record<VitalKey, VitalHistoryPoint[]>) : null;
    } catch {
      return null;
    }
  },
  saveHistory(history) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  },
};
