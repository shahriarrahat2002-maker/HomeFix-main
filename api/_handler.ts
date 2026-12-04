import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Request, Response } from 'express';
import { app, ensureDbReady } from '../server/index.js';

/**
 * Restores the original /api/... URL. vercel.json rewrites /api/<path> to
 * /api?__vpath=<path>; depending on the runtime, req.url is either that
 * rewritten form or the original path, so both are handled.
 */
function normalizeApiUrl(req: IncomingMessage): void {
  const parsed = new URL(req.url || '/api', 'http://localhost');
  const vpath = parsed.searchParams.get('__vpath');

  if (vpath !== null) {
    parsed.searchParams.delete('__vpath');
    const qs = parsed.searchParams.toString();
    req.url = `/api/${vpath.replace(/^\/+/, '')}${qs ? `?${qs}` : ''}`;
    return;
  }

  if (!parsed.pathname.startsWith('/api')) {
    const qs = parsed.searchParams.toString();
    req.url = `/api${parsed.pathname.startsWith('/') ? '' : '/'}${parsed.pathname}${qs ? `?${qs}` : ''}`;
  }
}

/** Plain Node response helper: works whether or not the runtime adds Express-style helpers. */
function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export async function handleVercelApi(req: IncomingMessage, res: ServerResponse): Promise<void> {
  normalizeApiUrl(req);

  try {
    await ensureDbReady();
  } catch (err: any) {
    const message =
      err?.message || 'Database connection failed. Check MONGODB_URI and MongoDB Atlas Network Access.';
    console.error('API startup error:', message);

    if (req.url?.startsWith('/api/health')) {
      sendJson(res, 200, { ok: false, dbState: 'disconnected', error: message });
      return;
    }
    sendJson(res, 503, { error: message });
    return;
  }

  await new Promise<void>((resolve) => {
    let settled = false;
    const done = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };
    res.once('finish', done);
    res.once('close', done);
    app(req as Request, res as Response, () => {
      if (!res.headersSent) {
        sendJson(res, 404, { error: `API route not found: ${req.method} ${req.url}` });
      }
      done();
    });
  });
}
