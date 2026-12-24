import { useMemo } from 'react';
import { computeMeshEffects, getWhatYouHearLabel } from '../data/effectsMap';
import { useAppStore } from '../stores/useAppStore';

export function useBodyEffects(categoryOverride?: string | null) {
  const vitals = useAppStore((s) => s.vitals);
  const storeCategory = useAppStore((s) => s.activeInsightsCategory);
  const selectedVitalKey = useAppStore((s) => s.selectedVitalKey);
  const activeCategory = categoryOverride !== undefined ? categoryOverride : storeCategory;

  return useMemo(() => {
    const { perMesh, legendItems } = computeMeshEffects(vitals, activeCategory, selectedVitalKey);
    const whatYouHear = getWhatYouHearLabel(vitals.hearingDb);
    return {
      vitals,
      activeCategory,
      selectedVitalKey,
      perMesh,
      legendItems,
      whatYouHear,
    };
  }, [vitals, activeCategory, selectedVitalKey]);
}
