import apiHandler from '../api/[...path].ts';
import { readFileSync } from 'node:fs';
import { createServer, request as upstreamRequest } from 'node:http';

const config = JSON.parse(
  readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'),
);
const routes = new Map(
  config.redirects.map(({ source, destination, permanent }) => [
    source,
    { destination, permanent },
  ]),
);
const headerRules = config.headers.map(({ source, headers }) => ({
  match: new RegExp('^' + source + '$'),
  headers,
}));

// Apply the repository's checked-in Vercel rules to the local Astro preview.
createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://127.0.0.1');
  for (const { match, headers } of headerRules) {
    if (match.test(url.pathname)) {
      for (const { key, value } of headers) response.setHeader(key, value);
    }
  }
  if (url.pathname === '/health') {
    response.writeHead(204).end();
    return;
  }
  if (url.pathname.startsWith('/api/')) { void apiHandler(request,response); return; }
  const match = routes.get(url.pathname);
  if (match) {
    response
      .writeHead(match.permanent ? 308 : 307, {
        Location: match.destination + url.search,
      })
      .end();
    return;
  }
  const upstream = upstreamRequest(
    {
      hostname: '127.0.0.1',
      port: 4321,
      method: request.method,
      path: url.pathname + url.search,
      headers: request.headers,
    },
    (result) => {
      for (const [key, value] of Object.entries(result.headers)) {
        if (value !== undefined && !response.hasHeader(key))
          response.setHeader(key, value);
      }
      response.statusCode = result.statusCode ?? 502;
      result.pipe(response);
    },
  );
  upstream.on('error', () => {
    response.statusCode = 502;
    response.end();
  });
  request.pipe(upstream);
}).listen(4322, '127.0.0.1');
