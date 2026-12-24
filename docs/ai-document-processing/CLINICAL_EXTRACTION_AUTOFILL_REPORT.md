# Clinical Extraction Auto-Fill Report

## Backend-Driven Extraction & Auto-Fill
- **Extract Information** uploads files to `/api/clinical-cases/:caseId/documents` and invokes `/api/clinical-cases/documents/:docId/extract` using `GeminiDemoExtractionProvider` (`@google/genai`, `GEMINI_API_KEY`, `GEMINI_MODEL`) or `MockExtractionProvider` in demo mode.
- Real processing states (`Uploading` → `Reading document` → `Identifying document type` → `Extracting information` → `Preparing case fields` → `Ready for review`) reflect actual API stages.
- Auto-fills Case Template, Case Title, Patient Alias, Age, Sex (when documented), Encounter Date, Affected Body Part, Recorded Diagnosis, and template-specific fields with per-field status badges (`Extracted — not verified`, `Needs review`, `Unreadable`, `Missing`, `Manually corrected`, `Human verified`).
- On failure, uploaded files are retained and a **Retry Extraction** button is provided.
