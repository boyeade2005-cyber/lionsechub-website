import { describe, expect, it } from 'vitest';
import { handleApi } from '../src/lib/server/api';
import { createCommandSession } from '../src/lib/server/command-auth';
import { CommandStore } from '../src/lib/server/command-store';
import { ingestAtlasSource } from '../src/lib/server/atlas';

describe('private platform API', () => {
  it('keeps Command and Atlas unavailable by default', async () => {
    const response = await handleApi(new Request('https://example.test/api/command/status'), {});
    expect(response.status).toBe(404);
    const atlas = await handleApi(new Request('https://example.test/api/atlas/status'), {});
    expect(atlas.status).toBe(404);
  });

  it('requires a verified session before touching storage', async () => {
    const env = { COMMAND_API_ENABLED: 'true', COMMAND_SESSION_SECRET: 's'.repeat(48) };
    const response = await handleApi(new Request('https://example.test/api/command/status'), env);
    expect(response.status).toBe(401);
    const token = createCommandSession({ sub: 'operator', role: 'analyst', csrf: 'c'.repeat(24) }, env.COMMAND_SESSION_SECRET);
    const authorised = await handleApi(new Request('https://example.test/api/command/status', { headers: { Authorization: `Bearer ${token}` } }), env);
    expect(authorised.status).toBe(200);
    expect((await authorised.json()).role).toBe('analyst');
  });

  it('persists institution-scoped records through the server-only store', async () => {
    let body = '';
    const fakeFetch: typeof fetch = async (_input, init) => {
      body = String(init?.body ?? '');
      return new Response(JSON.stringify([{ id: 'vacancy-1', institution_id: 'lionsec-hub' }]), { status: 201 });
    };
    const store = new CommandStore({ SUPABASE_URL: 'https://supabase.example', SUPABASE_SERVICE_ROLE_KEY: 'server-only' }, fakeFetch);
    const saved = await store.insert<{ institution_id: string }>('command_vacancies', { title: 'Research engineer', created_by: 'operator', updated_by: 'operator' });
    expect(saved[0].institution_id).toBe('lionsec-hub');
    expect(JSON.parse(body).institution_id).toBe('lionsec-hub');
    expect(JSON.parse(body).title).toBe('Research engineer');
  });

  it('ingests and timestamps a source payload when the explicit gate is enabled', async () => {
    const result = await ingestAtlasSource('nvd', { ATLAS_INGEST_ENABLED: 'true' }, async () =>
      new Response(JSON.stringify({ vulnerabilities: [{ cve: 'CVE-2026-1234', title: 'Upstream advisory', cvss: 7.4 }] })),
    );
    expect(result.status).toBe('ok');
    expect(result.records).toHaveLength(1);
    expect(result.records[0].assessment).toBe('source_reported');
    expect(result.records[0].retrievedAt).toBeTruthy();
  });
});

