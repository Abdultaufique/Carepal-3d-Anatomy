# CarePal Database Integrity Report

## SQLite Configuration & Backup
- Database engine: `better-sqlite3` with `WAL` journal mode and `PRAGMA foreign_keys = ON`.
- Pre-migration automatic backups are written to `data/backups/*.bak` before applying pending SQL migrations (`server/database/db.ts`).
- Manual audit backup created at `data/backups/carepal.sqlite.audit-*.bak`.

## Verified Schema & Migrations
- `001_initial_schema.sql`: `patients`, `patient_assessments` (preserved intact).
- `002_audit_and_cascade.sql`: audit & cascade rules.
- `003_assessment_anatomy_config.sql`: `anatomy_config_json` persistence.
- `004_clinical_cases.sql`: `case_templates`, `clinical_cases`, `clinical_documents`, `document_extractions`, `clinical_observations`, `medication_orders`, `medication_administrations`, `treatment_events`, `anatomy_findings`, `recovery_observations`, `case_shares`, `case_audit_log`.

## Persistence Verification
- `server/patientApi.test.ts` and `server/clinicalCasesApi.test.ts` both test full server + SQLite close/reopen cycles and pass.
