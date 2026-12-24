import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from '../server/app';
import { createDatabaseConnection, resolveDbPath } from '../server/database/db';

let cachedApp: ReturnType<typeof createApp> | null = null;

function getApp() {
  if (!cachedApp) {
    const db = createDatabaseConnection(resolveDbPath());
    cachedApp = createApp(db);
  }
  return cachedApp;
}

export default function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    if (req.url) {
      const parsed = new URL(req.url, 'http://localhost');
      const subPath = parsed.searchParams.get('__path');
      if (subPath !== null) {
        parsed.searchParams.delete('__path');
        const qs = parsed.searchParams.toString();
        req.url = `/api/${subPath.replace(/^\/+/, '')}${qs ? `?${qs}` : ''}`;
      }
    }
    const app = getApp();
    return app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Server initialization error';
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: msg }));
    return undefined;
  }
}
