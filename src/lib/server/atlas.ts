import { HttpError } from './validation.js';
import type { Environment } from './providers.js';

export type AtlasSourceId = 'cisa-kev' | 'nvd' | 'mitre-attack' | 'epss' | 'vendor-cert';
export interface AtlasSource {
  id: AtlasSourceId;
  name: string;
  url: string;
  attribution: string;
  redistribution: string;
  enabledByDefault: boolean;
}
export interface AtlasVulnerability {
  cve: string;
  title: string;
  source: AtlasSourceId;
  sourceUrl: string;
  sourcePublishedAt: string | null;
  retrievedAt: string;
  exploited: boolean | null;
  cvss: number | null;
  epss: number | null;
  sectors: string[];
  references: string[];
  assessment: 'source_reported' | 'lionsec_assessment';
}

export const atlasSources: readonly AtlasSource[] = [
  {
    id: 'cisa-kev',
    name: 'CISA Known Exploited Vulnerabilities Catalog',
    url: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',
    attribution: 'U.S. Cybersecurity and Infrastructure Security Agency',
    redistribution: 'Review current CISA terms and attribution before republishing.',
    enabledByDefault: false,
  },
  {
    id: 'nvd',
    name: 'NIST National Vulnerability Database',
    url: 'https://nvd.nist.gov/developers/vulnerabilities',
    attribution: 'National Institute of Standards and Technology',
    redistribution: 'NIST data terms and API rate limits apply.',
    enabledByDefault: false,
  },
  {
    id: 'mitre-attack',
    name: 'MITRE ATT&CK',
    url: 'https://attack.mitre.org/',
    attribution: 'MITRE',
    redistribution: 'Review ATT&CK license and versioning requirements.',
    enabledByDefault: false,
  },
  {
    id: 'epss',
    name: 'FIRST EPSS',
    url: 'https://www.first.org/epss/',
    attribution: 'Forum of Incident Response and Security Teams',
    redistribution: 'Review EPSS terms, version and retrieval limits.',
    enabledByDefault: false,
  },
  {
    id: 'vendor-cert',
    name: 'Approved vendor and CERT advisories',
    url: 'https://www.cisa.gov/news-events/cybersecurity-advisories',
    attribution: 'Original vendor or CERT publisher',
    redistribution: 'Each advisory requires individual rights and attribution review.',
    enabledByDefault: false,
  },
];

const cvePattern = /^CVE-\d{4}-\d{4,}$/i;
function sourceById(id: string) {
  return atlasSources.find((source) => source.id === id);
}

export function normalizeVulnerability(input: Record<string, unknown>, sourceId: AtlasSourceId, now = new Date()) {
  const source = sourceById(sourceId);
  if (!source) throw new HttpError(422, 'atlas_source_not_allowed');
  const cve = String(input.cve ?? input.cveID ?? '').toUpperCase();
  if (!cvePattern.test(cve)) throw new HttpError(422, 'atlas_cve_invalid');
  const cvss = typeof input.cvss === 'number' && input.cvss >= 0 && input.cvss <= 10 ? input.cvss : null;
  const epss = typeof input.epss === 'number' && input.epss >= 0 && input.epss <= 1 ? input.epss : null;
  const references = Array.isArray(input.references)
    ? input.references.filter((value): value is string => typeof value === 'string' && /^https:\/\//.test(value)).slice(0, 20)
    : [];
  return {
    cve,
    title: typeof input.title === 'string' ? input.title.slice(0, 300) : cve,
    source: sourceId,
    sourceUrl: typeof input.sourceUrl === 'string' && /^https:\/\//.test(input.sourceUrl) ? input.sourceUrl : source.url,
    sourcePublishedAt: typeof input.sourcePublishedAt === 'string' ? input.sourcePublishedAt : null,
    retrievedAt: now.toISOString(),
    exploited: typeof input.exploited === 'boolean' ? input.exploited : null,
    cvss,
    epss,
    sectors: Array.isArray(input.sectors) ? input.sectors.filter((value): value is string => typeof value === 'string').slice(0, 20) : [],
    references,
    assessment: 'source_reported' as const,
  } satisfies AtlasVulnerability;
}

export async function ingestAtlasSource(
  sourceId: AtlasSourceId,
  env: Environment,
  request: typeof fetch = fetch,
) {
  if (env.ATLAS_INGEST_ENABLED !== 'true')
    return { status: 'disabled' as const, source: sourceId, records: [], retrievedAt: null };
  const source = sourceById(sourceId);
  if (!source) throw new HttpError(422, 'atlas_source_not_allowed');
  try {
    const response = await request(source.url, {
      headers: { Accept: 'application/json', 'User-Agent': env.ATLAS_USER_AGENT ?? 'lionsec-hub-atlas/0.1' },
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return { status: 'failed' as const, source: sourceId, records: [], retrievedAt: new Date().toISOString() };
    const body = (await response.json()) as unknown;
    const items = Array.isArray(body) ? body : typeof body === 'object' && body !== null && Array.isArray((body as { vulnerabilities?: unknown }).vulnerabilities) ? (body as { vulnerabilities: unknown[] }).vulnerabilities : [];
    const records = items.slice(0, 500).flatMap((item) => {
      try { return [normalizeVulnerability((item ?? {}) as Record<string, unknown>, sourceId)]; } catch { return []; }
    });
    return { status: 'ok' as const, source: sourceId, records, retrievedAt: new Date().toISOString() };
  } catch {
    return { status: 'failed' as const, source: sourceId, records: [], retrievedAt: new Date().toISOString() };
  }
}

