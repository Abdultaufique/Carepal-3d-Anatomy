# Clinical Cases Database Report

## Migration & Backup (`server/database/db.ts`, `server/database/migrations/004_clinical_cases.sql`)
- Automatic pre-migration SQLite backup created in `<dbDir>/backups/*.bak` before applying pending migrations.
- Existing `patients` and `patient_assessments` tables are preserved with foreign keys enabled (`PRAGMA foreign_keys = ON`).

## New Tables
- `case_templates` (versioned schemas; 11 initial templates seeded)
- `clinical_cases`
- `clinical_documents` (with `UNIQUE(case_id, checksum_sha256)` duplicate prevention)
- `document_extractions` (`schema_version`, `extraction_json`, `review_status`)
- `clinical_observations` (separate timestamped vital & nursing events)
- `medication_orders` & `medication_administrations`
- `treatment_events`
- `anatomy_findings`
- `recovery_observations`
- `case_shares` & `case_audit_log`

## Protected Attachment Storage
Uploaded files are stored in `<dbDir>/clinical_uploads/`, outside `public/` and `dist/`, and validated by extension, MIME type, 15 MB size limit, and magic-byte file signature.
