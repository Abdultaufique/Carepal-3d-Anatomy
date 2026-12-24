import type { IncomingMessage, ServerResponse } from 'node:http';

let cachedApp: ((req: IncomingMessage, res: ServerResponse) => unknown) | null = null;

async function getApp() {
  if (!cachedApp) {
    const { createApp } = await import('../server/app');
    const { createDatabaseConnection, resolveDbPath } = await import('../server/database/db');
    const db = createDatabaseConnection(resolveDbPath());
    cachedApp = createApp(db) as unknown as (req: IncomingMessage, res: ServerResponse) => unknown;
  }
  return cachedApp;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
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
    const app = await getApp();
    return app(req, res);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Server initialization error';
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: msg }));
    return undefined;
  }
}
