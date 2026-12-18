import { commandCapabilities, authorizeCommand, verifyCommandSession } from './command-auth.js';
import { CommandStore } from './command-store.js';
import { HttpError } from './validation.js';
import type { Environment } from './providers.js';
import { json, limitedBody } from './api.js';

async function checkedJson(request: Request) {
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    throw new HttpError(415, 'json_required');
  const bytes = await limitedBody(request, 32768);
  return JSON.parse(Buffer.from(bytes).toString('utf8')) as Record<string, unknown>;
}

function objectPayload(value: Record<string, unknown>, allowed: readonly string[]) {
  const output: Record<string, unknown> = {};
  for (const key of allowed) if (key in value) output[key] = value[key];
  return output;
}

export async function handleCommandApi(request: Request, env: Environment = process.env) {
  if (env.COMMAND_API_ENABLED !== 'true') return json({ code: 'not_found' }, 404);
  const session = verifyCommandSession(request, env);
  const path = new URL(request.url).pathname.replace(/^\/api\/command\/?/, '');
  const store = new CommandStore(env);
  if (path === 'status' && request.method === 'GET') {
    authorizeCommand(session, 'read_dashboard');
    return json({
      service: 'LionSec Command',
      authenticated: true,
      role: session.role,
      capabilities: commandCapabilities(session.role),
      storageConfigured: Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY),
      mfa: session.mfa,
      modules: ['academy', 'recruitment', 'personnel', 'research', 'intelligence', 'incidents', 'partnerships', 'finance', 'audit'],
    });
  }
  if (path === 'vacancies' && request.method === 'GET') {
    authorizeCommand(session, 'manage_recruitment');
    return json(await store.list('command_vacancies', 'select=id,title,status,visibility,created_at,updated_at&order=created_at.desc'));
  }
  if (path === 'vacancies' && request.method === 'POST') {
    authorizeCommand(session, 'manage_recruitment', request);
    const input = await checkedJson(request);
    const value = objectPayload(input, ['title', 'discipline', 'description', 'status', 'visibility', 'closing_at', 'metadata']);
    if (typeof value.title !== 'string' || !value.title.trim()) throw new HttpError(422, 'vacancy_title_required');
    return json(await store.insert('command_vacancies', { ...value, created_by: session.sub, updated_by: session.sub }), 201);
  }
  if (path === 'publications' && request.method === 'GET') {
    authorizeCommand(session, 'manage_research');
    return json(await store.list('command_publications', 'select=id,title,status,approval_state,version,created_at,updated_at&order=updated_at.desc'));
  }
  if (path === 'publications' && request.method === 'POST') {
    authorizeCommand(session, 'manage_research', request);
    const input = await checkedJson(request);
    const value = objectPayload(input, ['title', 'slug', 'abstract', 'status', 'approval_state', 'version', 'metadata']);
    if (typeof value.title !== 'string' || typeof value.abstract !== 'string') throw new HttpError(422, 'publication_fields_required');
    return json(await store.insert('command_publications', { ...value, created_by: session.sub, updated_by: session.sub, approval_state: 'draft' }), 201);
  }
  if (path === 'incidents' && request.method === 'GET') {
    authorizeCommand(session, 'manage_incidents');
    return json(await store.list('command_incidents', 'select=id,reference,severity,status,created_at,updated_at&order=created_at.desc'));
  }
  if (path === 'incidents' && request.method === 'POST') {
    authorizeCommand(session, 'manage_incidents', request);
    const input = await checkedJson(request);
    const value = objectPayload(input, ['reference', 'title', 'severity', 'status', 'summary', 'metadata']);
    if (typeof value.title !== 'string' || typeof value.severity !== 'string') throw new HttpError(422, 'incident_fields_required');
    return json(await store.insert('command_incidents', { ...value, created_by: session.sub, updated_by: session.sub }), 201);
  }
  if (path === 'academy' && request.method === 'GET') {
    authorizeCommand(session, 'manage_academy');
    return json(await store.list('command_academy_courses', 'select=id,programme_id,title,status,created_at,updated_at&order=updated_at.desc'));
  }
  if (path === 'audit' && request.method === 'GET') {
    authorizeCommand(session, 'read_audit');
    return json(await store.list('command_audit_logs', 'select=id,actor_role,action,resource_type,resource_id,created_at&order=created_at.desc&limit=100'));
  }
  if (path === 'finance/registrations' && request.method === 'GET') {
    authorizeCommand(session, 'manage_finance');
    return json(
      await store.list(
        'lionsec_registrations',
        'select=reference,campaign,programme,country,tuition_minor,currency,state,email_status,created_at,updated_at&order=created_at.desc&limit=200',
      ),
    );
  }
  if (path === 'finance/invoices' && request.method === 'GET') {
    authorizeCommand(session, 'manage_finance');
    return json(
      await store.list(
        'lionsec_registration_invoices',
        'select=reference,registration_reference,amount,currency,state,created_at,updated_at,expires_at&order=created_at.desc&limit=200',
      ),
    );
  }
  if (path === 'finance/payments' && request.method === 'GET') {
    authorizeCommand(session, 'manage_finance');
    return json(
      await store.list(
        'lionsec_payment_submissions',
        'select=reference,registration_reference,invoice_reference,transaction_reference,amount,currency,receipt_content_type,receipt_size,state,created_at,reviewed_at,reviewed_by&order=created_at.desc&limit=200',
      ),
    );
  }
  const paymentReceiptMatch = path.match(/^finance\/payments\/([^/]+)\/receipt$/);
  if (paymentReceiptMatch && request.method === 'GET') {
    authorizeCommand(session, 'manage_finance');
    const payments = await store.list<{ receipt_object_path: string; receipt_content_type: string }>(
      'lionsec_payment_submissions',
      'select=receipt_object_path,receipt_content_type&reference=eq.' + encodeURIComponent(paymentReceiptMatch[1]),
    );
    const payment = payments[0];
    if (!payment) throw new HttpError(404, 'receipt_not_found');
    const response = await store.privateObject(payment.receipt_object_path);
    return new Response(response.body, {
      status: 200,
      headers: {
        'Content-Type': payment.receipt_content_type,
        'Cache-Control': 'no-store',
        'Content-Disposition': 'inline',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }
  const confirmPaymentMatch = path.match(/^finance\/payments\/([^/]+)\/confirm$/);
  if (confirmPaymentMatch && request.method === 'POST') {
    authorizeCommand(session, 'manage_finance', request);
    const input = await checkedJson(request);
    const amount = Number(input.amount);
    if (!Number.isSafeInteger(amount) || amount <= 0)
      throw new HttpError(422, 'invalid_payment_amount');
    const confirmed = await store.rpc<boolean>('confirm_bank_payment', {
      p_payment_reference: confirmPaymentMatch[1],
      p_actor: session.sub,
      p_amount: amount,
    });
    if (!confirmed) throw new HttpError(409, 'payment_confirmation_conflict');
    return json({ confirmed: true, reference: confirmPaymentMatch[1] });
  }
  return json({ code: 'not_found' }, 404);
}

