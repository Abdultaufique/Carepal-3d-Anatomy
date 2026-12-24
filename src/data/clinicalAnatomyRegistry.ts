import { mapClinicalFindingToAnatomy } from '../anatomy/ClinicalFindingMapper';

export interface ClinicalAnatomyMapping {
  anatomicalStructureId: string;
  displayName: string;
  anatomicalSystem: string;
  bodyRegion: 'head' | 'chest' | 'abdomen' | 'pelvis' | 'legs' | 'full';
  laterality: 'left' | 'right' | 'bilateral' | 'midline' | 'unspecified';
  available3dAsset: boolean;
  assetMeshNames: string[];
  unavailableReason?: string;
}

export function resolveClinicalAnatomyMapping(
  structureQuery: string,
  lateralityInput?: string
): ClinicalAnatomyMapping {
  const mapped = mapClinicalFindingToAnatomy({
    findingId: 'res-1',
    originalWording: structureQuery,
    laterality: lateralityInput,
    sourceDocument: 'clinical-record',
    sourcePage: 1,
    verificationStatus: 'pending',
  });

  return {
    anatomicalStructureId: mapped.canonicalConceptId,
    displayName: mapped.normalizedTerm,
    anatomicalSystem: mapped.conditionType,
    bodyRegion: mapped.bodyRegion,
    laterality: mapped.laterality,
    available3dAsset: mapped.available,
    assetMeshNames: mapped.meshNames,
    unavailableReason: mapped.unavailableReason,
  };
}
