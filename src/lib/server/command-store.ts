import { HttpError } from './validation.js';
import type { Environment } from './providers.js';

const tableNames = new Set([
  'command_vacancies',
  'command_candidates',
  'command_faculty',
  'command_publications',
  'command_research_projects',
  'command_incidents',
  'command_academy_courses',
  'command_academy_cohorts',
  'command_institutional_enquiries',
  'command_technology_records',
  'command_audit_logs',
  'lionsec_registrations',
  'lionsec_registration_invoices',
  'lionsec_payment_submissions',
  'atlas_vulnerabilities',
  'atlas_annotations',
  'atlas_sources',
]);

export class CommandStore {
  constructor(
    private env: Environment,
    private request: typeof fetch = fetch,
  ) {}

  private async call<T>(path: string, init: RequestInit): Promise<T> {
    if (
      !this.env.SUPABASE_URL?.startsWith('https://') ||
      !this.env.SUPABASE_SERVICE_ROLE_KEY
    )
      throw new HttpError(503, 'command_storage_unconfigured');
    const response = await this.request(`${this.env.SUPABASE_URL}/rest/v1/${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        apikey: this.env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${this.env.SUPABASE_SERVICE_ROLE_KEY}`,
        ...(init.headers ?? {}),
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new HttpError(503, 'command_storage_unavailable');
    return (await response.json()) as T;
  }

  async list<T>(table: string, query = 'select=*') {
    if (!tableNames.has(table)) throw new HttpError(400, 'invalid_command_table');
    return this.call<T[]>(`${table}?${query}`, { method: 'GET' });
  }

  async insert<T>(table: string, value: Record<string, unknown>) {
    if (!tableNames.has(table)) throw new HttpError(400, 'invalid_command_table');
    return this.call<T[]>(table, {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ institution_id: 'lionsec-hub', ...value }),
    });
  }

  async update<T>(table: string, query: string, value: Record<string, unknown>) {
    if (!tableNames.has(table)) throw new HttpError(400, 'invalid_command_table');
    return this.call<T[]>(`${table}?${query}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(value),
    });
  }

  async rpc<T>(name: 'confirm_bank_payment', value: Record<string, unknown>) {
    return this.call<T>(`rpc/${name}`, {
      method: 'POST',
      body: JSON.stringify(value),
    });
  }

  async privateObject(path: string) {
    if (!this.env.SUPABASE_STORAGE_BUCKET)
      throw new HttpError(503, 'command_storage_unconfigured');
    const encodedPath = path.split('/').map(encodeURIComponent).join('/');
    const response = await this.request(
      `${this.env.SUPABASE_URL}/storage/v1/object/${encodeURIComponent(this.env.SUPABASE_STORAGE_BUCKET)}/${encodedPath}`,
      {
        method: 'GET',
        headers: {
          apikey: this.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
          Authorization: `Bearer ${this.env.SUPABASE_SERVICE_ROLE_KEY ?? ''}`,
        },
        signal: AbortSignal.timeout(10000),
      },
    );
    if (!response.ok) throw new HttpError(404, 'receipt_not_found');
    return response;
  }
}

