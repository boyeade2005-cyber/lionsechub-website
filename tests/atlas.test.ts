import { describe, expect, it } from 'vitest';
import { ingestAtlasSource, normalizeVulnerability } from '../src/lib/server/atlas';

describe('Atlas source handling', () => {
  it('normalizes source-reported vulnerability data without inventing fields', () => {
    const record = normalizeVulnerability({ cve: 'CVE-2026-1234', title: 'Example', exploited: true, cvss: 8.2, epss: 0.9, references: ['https://example.test/advisory', 'not-a-url'] }, 'cisa-kev');
    expect(record.cve).toBe('CVE-2026-1234');
    expect(record.assessment).toBe('source_reported');
    expect(record.references).toEqual(['https://example.test/advisory']);
    expect(record.retrievedAt).toBeTruthy();
  });

  it('fails closed when ingestion is not enabled', async () => {
    const result = await ingestAtlasSource('nvd', { ATLAS_INGEST_ENABLED: 'false' }, async () => new Response('unexpected'));
    expect(result.status).toBe('disabled');
    expect(result.records).toHaveLength(0);
  });

  it('reports upstream failures rather than fabricating intelligence', async () => {
    const result = await ingestAtlasSource('nvd', { ATLAS_INGEST_ENABLED: 'true' }, async () => new Response('down', { status: 503 }));
    expect(result.status).toBe('failed');
    expect(result.records).toHaveLength(0);
  });
});

