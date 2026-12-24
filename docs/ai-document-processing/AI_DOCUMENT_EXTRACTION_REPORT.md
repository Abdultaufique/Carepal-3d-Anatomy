# AI Document Extraction Report

## Provider Abstraction (`server/services/extractionProvider.ts`)
- Interface: `ClinicalDocumentExtractionProvider`
- Implemented providers:
  1. `GeminiDemoExtractionProvider` (official `@google/genai` SDK, `responseMimeType: 'application/json'`, strict `GEMINI_RESPONSE_SCHEMA`).
  2. `MockExtractionProvider` (deterministic educational demo parser for synthetic nursing notes, fracture reports, dental records, and ambiguous prescriptions).
  3. `ApprovedClinicalExtractionProvider` (adapter stub throwing until configured and approved).

## Server-Side Configuration
- `GEMINI_DEMO_EXTRACTION_ENABLED=true` (default)
- `ALLOW_REAL_PATIENT_GEMINI_UPLOADS=false` (default — blocks `authorized_patient` mode from calling Gemini Developer API)
- `GEMINI_MODEL=gemini-helium` (default)
- `GEMINI_API_KEY` read exclusively from `process.env.GEMINI_API_KEY` on the server; never exposed to Vite client bundles, `localStorage`, API responses, or logs.

## Schema Version
`clinical-extraction-v1` in `src/types/clinicalCases.ts`.
