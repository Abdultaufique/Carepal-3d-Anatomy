# Bone Metadata Verification (`BONE_METADATA_VERIFICATION.md`)

- **Registry**: `src/data/anatomyStructureInfo.ts` (`getBoneStructureInfo`, `normalizeStructureName`, `detectAnatomicalSide`).
- **Coverage**:
  - **Individual Ribs 1–12** (`Eleventh rib.l` -> `Costa 11 (Left)`, `Axial skeleton`, `Thoracic cage`, `Typical floating rib`, posterior T11 articulation, no anterior sternal attachment, left kidney/spleen relationships).
  - **Sternum**, **Costal cartilages**, **Skull & Facial bones** (Frontal, Parietal, Temporal, Occipital, Sphenoid, Ethmoid, Maxilla, Mandible, Zygomatic, Nasal, Teeth), **Vertebral column** (C1–C7, T1–T12, L1–L5, Sacrum, Coccyx), **Upper limbs** (Clavicle, Scapula, Humerus, Radius, Ulna, Carpals, Metacarpals, Phalanges), **Pelvis & Lower limbs** (Ilium, Ischium, Pubis, Pelvis, Femur, Patella, Tibia, Fibula, Tarsals, Metatarsals, Phalanges).
- **Fallback**: Unrecognized structures return `null` and display `"Detailed information unavailable for this structure."` rather than inventing anatomy.
- **Unit Tests**: Verified in `src/data/anatomyStructureInfo.test.ts` (laterality normalization, `Eleventh rib.l` T11 floating rib metadata, `Sternum`, `Femur.r`, and `null` fallback).
