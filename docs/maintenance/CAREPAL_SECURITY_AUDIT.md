# CarePal Security Audit

## Dependency & Vulnerability Audit
- `npm audit --omit=dev`: **0 vulnerabilities** (0 critical, 0 high, 0 moderate, 0 low across 255 production dependencies).

## Secrets & API Key Hygiene
- `GEMINI_API_KEY` is read exclusively server-side (`server/services/extractionProvider.ts`), loaded from `.env` (`server/index.ts`), and excluded from Git via `.gitignore`.
- No `VITE_GEMINI_API_KEY` or hardcoded API key exists in frontend or backend source files.
- *Operator Note*: Because an API key was pasted in chat earlier, revoke/rotate that key in Google AI Studio and update `.env` or your hosting secret manager before any public deployment.

## Access Control & Upload Validation
- Protected attachment storage (`<dbDir>/clinical_uploads/`) sits outside `public/` and `dist/`.
- File uploads validate extensions, MIME types, 15 MB limits, magic-byte signatures, and SHA-256 duplicate checksums.
- Backend endpoints enforce `assertPermission(caseId, actor, permission)` for `view_case`, `upload_documents`, `extract_information`, `verify_information`, `add_observations`, `manage_access`, and `export_records`.
- Real patient uploads to Gemini Developer API are blocked (`ALLOW_REAL_PATIENT_GEMINI_UPLOADS=false`).
