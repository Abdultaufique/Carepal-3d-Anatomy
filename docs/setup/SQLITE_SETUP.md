# CarePal SQLite Patient Records Setup & Operations

## Database Location
- Default SQLite database path: `data/carepal.sqlite` (outside `public/`, never served by Vite static hosting).
- Override via `CAREPAL_DB_PATH=/custom/path/carepal.sqlite`.
- Foreign keys (`PRAGMA foreign_keys = ON`) and WAL mode (`PRAGMA journal_mode = WAL`) are enabled automatically.

## Scripts
- `npm run dev` — Starts both the Express + SQLite API server (`http://localhost:3001`) and the Vite frontend (`http://localhost:5173` with `/api` proxy).
- `npm run dev:server` — Starts only the API server.
- `npm run dev:client` — Starts only the Vite frontend.
- `npm run db:migrate` — Runs SQL migrations in `server/database/migrations/` without starting the HTTP server.
- `npm run db:seed` — Optional development-only sample seed script (never run automatically in production).
- `npm run build && npm run start` — Builds the frontend and serves both `dist/` and `/api/*` from the Node/Express server.

## Backup & Restore
1. Stop the server (or run SQLite online backup) so WAL frames are checkpointed.
2. Copy `data/carepal.sqlite` (and any `-wal`/`-shm` files if present) to a separate backup directory outside `data/`.
3. To restore on another machine, place the backed-up `carepal.sqlite` into `data/carepal.sqlite` (or set `CAREPAL_DB_PATH`) and run `npm run db:migrate`.
