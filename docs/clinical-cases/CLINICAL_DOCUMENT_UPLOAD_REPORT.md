# Clinical Document Upload Report

## Upload-First Modal (`src/components/clinical/CreateClinicalCaseModal.tsx`)
- Upgraded **Create New Clinical Case** to an upload-first workflow supporting drag-and-drop and browse for **PDF, JPG, JPEG, PNG, and WEBP**.
- Displays filename, MIME type, file size, queued/uploaded status, image zoom (`50%`–`300%`), inline PDF preview, and file removal prior to extraction.
- Files are stored in protected server-side storage (`<dbDir>/clinical_uploads/`) outside `public/` and `dist/` with magic-byte signature validation and SHA-256 duplicate detection.
