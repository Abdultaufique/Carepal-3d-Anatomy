import fs from 'node:fs';
import path from 'node:path';
import { createApp } from './app';
import { createDatabaseConnection, resolveDbPath } from './database/db';

const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}

const PORT = Number(process.env.PORT) || 3001;
const dbPath = resolveDbPath();
const db = createDatabaseConnection(dbPath);
const app = createApp(db);

const server = app.listen(PORT, () => {
  console.info(`[CarePal API] Listening on http://localhost:${PORT} (SQLite: ${dbPath})`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
