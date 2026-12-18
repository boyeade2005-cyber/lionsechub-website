import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleApi } from '../src/lib/server/api.js';
export const config = { api: { bodyParser: false } };
export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
) {
  const chunks: Buffer[] = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > 65536) {
      res.writeHead(413, { 'Cache-Control': 'no-store' });
      res.end();
      return;
    }
    chunks.push(Buffer.from(chunk));
  }
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers))
    if (value) headers.set(key, Array.isArray(value) ? value.join(',') : value);
  const response = await handleApi(
    new Request('https://internal.local' + req.url, {
      method: req.method,
      headers,
      body: ['GET', 'HEAD'].includes(req.method ?? 'GET')
        ? undefined
        : Buffer.concat(chunks),
    }),
  );
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}
