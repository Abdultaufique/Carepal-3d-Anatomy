import { createDatabaseConnection, resolveDbPath } from './db';

const dbPath = resolveDbPath();
const db = createDatabaseConnection(dbPath);
db.close();
console.info(`[CarePal DB] SQLite migrations applied successfully at ${dbPath}`);
