# Document Verification Report

## Side-by-Side Verification Workflow (`src/components/clinical/DocumentUploadAndReview.tsx`)
- **Left Pane**: Protected original document viewer (`<img>` with zoom controls or `<iframe>` PDF viewer) served from `/api/clinical-cases/documents/:docId/content` after RBAC permission verification.
- **Right Pane**: Structured extracted fields with confidence categories (`high`, `medium`, `low`, `unreadable`, `missing`), source page numbers, source snippets, and **Accept / Correct / Reject** controls.

## Handwriting & Low-Confidence Guardrail
- In `ClinicalCasesRepository.reviewAndApproveExtraction`, any medication order with `low` or `unreadable` confidence cannot be silently approved (`422 VERIFICATION_REQUIRED`) until manually corrected, explicitly verified, or rejected.
- Approved records preserve provenance (`ai_extracted`, `human_corrected`, `human_verified`, `manual`) and `source_document_id`.
