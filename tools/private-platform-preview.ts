import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { handleCommandApi } from '../src/lib/server/command-api';
import { handleAtlasApi } from '../src/lib/server/atlas-api';

const port = Number(process.env.PRIVATE_PLATFORM_PORT ?? 4330);
const env = process.env;
const escape = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char);

function shell(title: string, service: string) {
  const enabled = env.COMMAND_API_ENABLED === 'true';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)} | LionSec Hub</title><style>body{margin:0;background:#020a13;color:#f2f5f9;font:16px/1.6 system-ui,sans-serif}main{max-width:880px;margin:10vh auto;padding:32px}h1{font-size:clamp(2rem,5vw,4rem);letter-spacing:-.04em}p{color:#a8b5c7}.badge{display:inline-block;border:1px solid #c5a66b;color:#ffc857;padding:6px 10px;border-radius:999px;text-transform:uppercase;font-size:.75rem;letter-spacing:.12em}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-top:28px}.card{background:#081625;border:1px solid #1a3048;padding:18px;border-radius:12px}.lock{color:#6ee7b7}</style></head><body><main><span class="badge">Private operator surface</span><h1>${escape(title)}</h1><p>${escape(service)} is isolated from the public Astro routes. This local preview intentionally shows no records until a verified server-side session with MFA is supplied.</p><div class="grid"><div class="card"><strong class="lock">Access boundary</strong><br>Authorization header + MFA + CSRF for mutations</div><div class="card"><strong class="lock">Storage</strong><br>${enabled && env.SUPABASE_URL ? 'Supabase adapter configured' : 'Provider configuration required'}</div><div class="card"><strong class="lock">Audit</strong><br>Every sensitive mutation is designed to be recorded</div></div><p><a href="/command" style="color:#ffc857">Command</a> · <a href="/atlas" style="color:#ffc857">Atlas</a></p></main></body></html>`;
}

function scottDraftPreview() {
  const imagePath = join(process.cwd(), '.review-private', 'scott-profile.original.jpg');
  const image = existsSync(imagePath)
    ? `data:image/jpeg;base64,${readFileSync(imagePath).toString('base64')}`
    : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Scott Altiparmak | Public profile preview</title><style>body{margin:0;background:#020a13;color:#f2f5f9;font:16px/1.6 system-ui,sans-serif}main{max-width:920px;margin:6vh auto;padding:32px}.grid{display:grid;grid-template-columns:minmax(180px,320px) 1fr;gap:32px;align-items:start}img{width:100%;aspect-ratio:1;object-fit:cover;border:1px solid #c5a66b;border-radius:18px}.badge{display:inline-block;border:1px solid #c5a66b;color:#ffc857;padding:6px 10px;border-radius:999px;text-transform:uppercase;font-size:.75rem;letter-spacing:.12em}h1{font-size:clamp(2rem,5vw,4rem);letter-spacing:-.04em}h2{color:#ffc857;font-size:1.1rem}p{color:#a8b5c7}.notice{border-left:3px solid #6ee7b7;background:#081625;padding:16px}@media(max-width:680px){.grid{grid-template-columns:1fr}}</style></head><body><main><span class="badge">Public profile preview</span><h1>Scott Altiparmak</h1><div class="grid"><div>${image ? `<img src="${image}" alt="Scott Altiparmak supplied portrait" />` : '<p>Supplied portrait is not available in the local review directory.</p>'}</div><div><h2>Title</h2><p>Information Security &amp; Digital Engagement Lead</p><h2>Biography</h2><p>Scott contributes to LionSec Hub's cybersecurity education and international digital engagement initiatives. His work focuses on making complex cybersecurity concepts accessible, promoting practical technical development, and helping aspiring professionals navigate the evolving global cybersecurity landscape. Through technical content, community engagement and career-focused education, Scott supports LionSec Hub's mission to develop the next generation of security professionals.</p><div class="notice"><strong>Publication state</strong><p>This loopback preview mirrors the approved public profile. The public faculty and leadership routes now include Scott's profile.</p></div></div></div></main></body></html>`;
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', `http://127.0.0.1:${port}`);
  if (url.pathname === '/health') {
    response.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    response.end(JSON.stringify({ service: 'private-platform-preview', enabled: env.COMMAND_API_ENABLED === 'true' }));
    return;
  }
  if (url.pathname.startsWith('/api/command') || url.pathname.startsWith('/api/atlas')) {
    const body: Buffer[] = [];
    for await (const chunk of request) body.push(Buffer.from(chunk));
    const headers = new Headers();
    for (const [key, value] of Object.entries(request.headers)) if (value) headers.set(key, Array.isArray(value) ? value.join(',') : value);
    const target = url.pathname.startsWith('/api/command') ? handleCommandApi : handleAtlasApi;
    const upstream = await target(new Request(url.href, { method: request.method, headers, body: ['GET', 'HEAD'].includes(request.method ?? 'GET') ? undefined : Buffer.concat(body) }), env);
    response.writeHead(upstream.status, Object.fromEntries(upstream.headers));
    response.end(Buffer.from(await upstream.arrayBuffer()));
    return;
  }
  if (url.pathname === '/command/personnel/scott-altiparmak') {
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    response.end(scottDraftPreview());
    return;
  }
  if (url.pathname === '/command' || url.pathname === '/') {
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    response.end(shell('LionSec Command', 'Secure institutional administration platform'));
    return;
  }
  if (url.pathname === '/atlas') {
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    response.end(shell('LionSec Atlas', 'Cyber vulnerability and security intelligence platform'));
    return;
  }
  response.writeHead(404, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify({ code: 'not_found' }));
});

server.listen(port, '127.0.0.1', () => console.log(`Private platform preview: http://127.0.0.1:${port}/command`));

