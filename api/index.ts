import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleVercelApi } from './_handler.js';

/**
 * Single Vercel serverless function for the whole API.
 * vercel.json rewrites every /api/<path> request here as /api?__vpath=<path>,
 * and _handler.ts restores the original URL before handing it to Express.
 */
export default async function handler(req: IncomingMessage, res: ServerResponse) {
  return handleVercelApi(req, res);
}
