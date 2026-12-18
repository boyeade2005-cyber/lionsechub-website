import { authorizeCommand, verifyCommandSession } from './command-auth.js';
import { CommandStore } from './command-store.js';
import { atlasSources, ingestAtlasSource } from './atlas.js';
import type { Environment } from './providers.js';
import { json, limitedBody } from './api.js';
import { HttpError } from './validation.js';

export async function handleAtlasApi(request: Request, env: Environment = process.env) {
  if (env.COMMAND_API_ENABLED !== 'true') return json({ code: 'not_found' }, 404);
  const session = verifyCommandSession(request, env);
  const path = new URL(request.url).pathname.replace(/^\/api\/atlas\/?/, '');
  const store = new CommandStore(env);
  if (path === 'status' && request.method === 'GET') {
    authorizeCommand(session, 'manage_intelligence');
    return json({ service: 'LionSec Atlas', ingestionEnabled: env.ATLAS_INGEST_ENABLED === 'true', sources: atlasSources });
  }
  if (path === 'vulnerabilities' && request.method === 'GET') {
    authorizeCommand(session, 'manage_intelligence');
    return json(await store.list('atlas_vulnerabilities', 'select=id,cve,title,source,exploited,cvss,epss,retrieved_at&order=retrieved_at.desc&limit=200'));
  }
  if (path === 'ingest' && request.method === 'POST') {
    authorizeCommand(session, 'manage_intelligence', request);
    if (!request.headers.get('content-type')?.startsWith('application/json')) throw new HttpError(415, 'json_required');
    const input = JSON.parse(Buffer.from(await limitedBody(request, 4096)).toString('utf8')) as { source?: string };
    const source = atlasSources.find((item) => item.id === input.source);
    if (!source) throw new HttpError(422, 'atlas_source_not_allowed');
    const result = await ingestAtlasSource(source.id, env);
    if (result.status === 'ok' && result.records.length) {
      for (const record of result.records) await store.insert('atlas_vulnerabilities', { ...record, ingested_by: session.sub });
    }
    return json({ ...result, persisted: result.status === 'ok' ? result.records.length : 0 });
  }
  if (path === 'export' && request.method === 'GET') {
    authorizeCommand(session, 'manage_intelligence');
    return json({ format: 'json', generatedAt: new Date().toISOString(), records: await store.list('atlas_vulnerabilities', 'select=*&order=retrieved_at.desc&limit=500') });
  }
  return json({ code: 'not_found' }, 404);
}

