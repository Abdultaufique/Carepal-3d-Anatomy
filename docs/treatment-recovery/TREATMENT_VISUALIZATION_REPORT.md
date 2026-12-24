# Treatment Visualization Report

## Separation of Timelines
`ClinicalCaseDetailView.tsx` (Treatment tab) separates:
1. **Prescription Orders Timeline** (`medication_orders`)
2. **Medication Administration Events** (`medication_administrations`, distinguishing `Prescribed`, `Administered`, `Missed`, `Held`, `Discontinued`, `Refused`, `Unclear`, `Not documented`)
3. **Documented Procedures & Interventions** (`treatment_events`)

## Educational Route Pathways & Device Rules
- Oral, IV, IM, and Subcutaneous routes display labeled educational pathway illustrations.
- Orthopedic cases display plaster cast immobilization details when documented and explicitly note when no internal rods, plates, or screws are documented.
