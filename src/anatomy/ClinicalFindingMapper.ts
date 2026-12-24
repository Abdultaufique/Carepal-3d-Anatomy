import {
  ANATOMY_ASSET_REGISTRY,
  type AnatomyAssetEntry,
  type AnatomyRegion,
  type AnatomySide,
} from './AnatomyAssetRegistry';

export interface MappedClinicalFinding {
  findingId: string;
  originalWording: string;
  normalizedTerm: string;
  canonicalConceptId: string;
  laterality: AnatomySide;
  bodyRegion: AnatomyRegion;
  conditionType: string;
  sourceDocument: string;
  sourcePage: number;
  verificationStatus: string;
  mappedAssetIds: string[];
  meshNames: string[];
  supportingMeshNames: string[];
  available: boolean;
  unavailableReason?: string;
  ambiguous: boolean;
}

function detectLaterality(text: string, explicitSide?: string): AnatomySide {
  const combined = `${explicitSide ?? ''} ${text}`.toLowerCase();
  const hasLeft = /\bleft\b|\.l\b|\btooth\s*(2[1-8]|3[1-8])\b/.test(combined);
  const hasRight = /\bright\b|\.r\b|\btooth\s*(1[1-8]|4[1-8])\b/.test(combined);
  if (hasLeft && hasRight) return 'bilateral';
  if (hasLeft) return 'left';
  if (hasRight) return 'right';
  if (/\bbilateral\b/.test(combined)) return 'bilateral';
  return 'unspecified';
}

export function mapClinicalFindingToAnatomy(input: {
  findingId: string;
  originalWording: string;
  laterality?: string;
  conditionType?: string;
  sourceDocument: string;
  sourcePage: number;
  verificationStatus: string;
}): MappedClinicalFinding {
  const q = input.originalWording.toLowerCase().trim();
  const side = detectLaterality(q, input.laterality);

  // 1. Exact alias matching first (handles teeth like "tooth 36", "tooth 46", "left distal radius", "right lung")
  let matched: AnatomyAssetEntry | undefined = ANATOMY_ASSET_REGISTRY.find((entry) =>
    entry.aliases.some((alias) => q.includes(alias))
  );

  // 2. Structured bone + laterality rule (prevents selecting wrong side or similar-word mesh)
  if (!matched) {
    const boneTerms = ['radius', 'ulna', 'humerus', 'femur', 'tibia', 'fibula'];
    for (const bone of boneTerms) {
      if (q.includes(bone)) {
        if (side === 'left' || side === 'right') {
          matched = ANATOMY_ASSET_REGISTRY.find((e) => e.conceptId === `${bone}_${side}`);
        } else {
          // Ambiguous laterality for a paired bone: require manual confirmation rather than guessing!
          return {
            findingId: input.findingId,
            originalWording: input.originalWording,
            normalizedTerm: bone,
            canonicalConceptId: `${bone}_ambiguous`,
            laterality: 'unspecified',
            bodyRegion: bone === 'femur' || bone === 'tibia' || bone === 'fibula' ? 'legs' : 'chest',
            conditionType: input.conditionType ?? 'orthopedic',
            sourceDocument: input.sourceDocument,
            sourcePage: input.sourcePage,
            verificationStatus: input.verificationStatus,
            mappedAssetIds: [],
            meshNames: [],
            supportingMeshNames: [],
            available: false,
            unavailableReason: `Laterality (left/right) for "${bone}" is ambiguous and requires manual confirmation.`,
            ambiguous: true,
          };
        }
        break;
      }
    }
  }

  // 3. Organ + laterality rule (lung, kidney)
  if (!matched && q.includes('lung')) {
    if (side === 'right') {
      matched = ANATOMY_ASSET_REGISTRY.find((e) => e.conceptId === 'lung_right');
    } else if (side === 'left') {
      matched = ANATOMY_ASSET_REGISTRY.find((e) => e.conceptId === 'lung_left');
    } else {
      matched = ANATOMY_ASSET_REGISTRY.find((e) => e.conceptId === 'lungs_bilateral');
    }
  }

  if (!matched && q.includes('kidney')) {
    if (side === 'right') {
      matched = ANATOMY_ASSET_REGISTRY.find((e) => e.conceptId === 'kidney_right');
    } else if (side === 'left') {
      matched = ANATOMY_ASSET_REGISTRY.find((e) => e.conceptId === 'kidney_left');
    }
  }

  if (!matched) {
    return {
      findingId: input.findingId,
      originalWording: input.originalWording,
      normalizedTerm: input.originalWording,
      canonicalConceptId: 'unmapped_asset',
      laterality: side,
      bodyRegion: 'full',
      conditionType: input.conditionType ?? 'general',
      sourceDocument: input.sourceDocument,
      sourcePage: input.sourcePage,
      verificationStatus: input.verificationStatus,
      mappedAssetIds: [],
      meshNames: [],
      supportingMeshNames: [],
      available: false,
      unavailableReason: 'Detailed 3D anatomy asset not available.',
      ambiguous: false,
    };
  }

  return {
    findingId: input.findingId,
    originalWording: input.originalWording,
    normalizedTerm: matched.displayName,
    canonicalConceptId: matched.conceptId,
    laterality: matched.side === 'unspecified' ? side : matched.side,
    bodyRegion: matched.bodyRegion,
    conditionType: input.conditionType ?? matched.system,
    sourceDocument: input.sourceDocument,
    sourcePage: input.sourcePage,
    verificationStatus: input.verificationStatus,
    mappedAssetIds: matched.available ? [matched.conceptId] : [],
    meshNames: matched.meshNames,
    supportingMeshNames: matched.supportingMeshNames ?? [],
    available: matched.available,
    unavailableReason: matched.available
      ? undefined
      : (matched.unavailableReason ?? 'Detailed 3D anatomy asset not available.'),
    ambiguous: false,
  };
}
