import { academyReply } from './academy-reply.js';
import { createCipheriv, createHmac, randomBytes } from 'node:crypto';
import type { Submission } from './validation.js';
import { HttpError } from './validation.js';
export type Environment = Record<string, string | undefined>;
export function fingerprint(value: string, key: string) {
  return createHmac('sha256', key).update(value).digest('hex');
}
export function encrypt(value: unknown, key: string) {
  const iv = randomBytes(12),
    cipher = createCipheriv('aes-256-gcm', Buffer.from(key, 'base64'), iv);
  const data = Buffer.concat([
    cipher.update(JSON.stringify(value), 'utf8'),
    cipher.final(),
  ]);
  return [
    'v1',
    iv.toString('base64'),
    cipher.getAuthTag().toString('base64'),
    data.toString('base64'),
  ].join('.');
}
export function configured(env: Environment) {
  return !!(
    env.APP_ORIGIN?.startsWith('https://') &&
    env.SUPABASE_URL?.startsWith('https://') &&
    env.SUPABASE_SERVICE_ROLE_KEY &&
    env.DATA_ENCRYPTION_KEY &&
    Buffer.from(env.DATA_ENCRYPTION_KEY, 'base64').length === 32 &&
    env.RATE_LIMIT_SECRET &&
    env.TURNSTILE_SECRET_KEY &&
    env.PUBLIC_TURNSTILE_SITE_KEY
  );
}
export class SupabaseStore {
  constructor(
    private env: Environment,
    private request: typeof fetch = fetch,
  ) {}
  async rpc<T>(name: string, body: unknown): Promise<T> {
    const response = await this.request(
      this.env.SUPABASE_URL + '/rest/v1/rpc/' + name,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: this.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
          Authorization: 'Bearer ' + this.env.SUPABASE_SERVICE_ROLE_KEY,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10000),
      },
    );
    if (response.status === 409)
      throw new HttpError(409, 'idempotency_conflict');
    if (!response.ok) throw new HttpError(503, 'storage_unavailable');
    return (await response.json()) as T;
  }
}
export async function verifyChallenge(
  token: string,
  kind: string,
  env: Environment,
  request: typeof fetch = fetch,
) {
  if (!token || token.length > 2048) return false;
  const response = await request(
    'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: env.TURNSTILE_SECRET_KEY,
        response: token,
      }),
      signal: AbortSignal.timeout(8000),
    },
  );
  const data = (await response.json()) as {
    success?: boolean;
    hostname?: string;
    action?: string;
    challenge_ts?: string;
  };
  const age = Date.now() - Date.parse(data.challenge_ts ?? '');
  return (
    response.ok &&
    data.success === true &&
    data.hostname === new URL(env.APP_ORIGIN!).hostname &&
    data.action === kind &&
    Number.isFinite(age) &&
    age >= -60000 &&
    age <= 300000
  );
}
export async function sendConfirmation(
  submission: Submission,
  reference: string,
  env: Environment,
  request: typeof fetch = fetch,
) {
  if (!env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL) return false;
  const copy = {
    en: [
      'LionSec Hub enquiry received',
      'We have securely recorded your enquiry. Your reference is ',
      'This is an acknowledgement, not a payment request or enrolment confirmation.',
    ],
    fr: [
      'Demande reçue — LionSec Hub',
      'Votre demande a été enregistrée. Votre référence est ',
      'Cet accusé de réception ne constitue ni une admission ni une demande de paiement.',
    ],
    ar: [
      'تم استلام طلبك — LionSec Hub',
      'تم تسجيل طلبك. الرقم المرجعي هو ',
      'هذا إشعار استلام وليس قبولاً أو طلب دفع.',
    ],
  }[submission.language];
  const message = submission.kind === 'admission' && submission.programme
    ? academyReply(submission, reference)
    : { subject: copy[0], text: copy[1] + reference + '\n\n' + copy[2] };
  const response = await request('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + env.RESEND_API_KEY,
      'Content-Type': 'application/json',
      'Idempotency-Key': 'confirmation-' + reference,
    },
    body: JSON.stringify({
      from: env.RESEND_FROM_EMAIL,
      to: [submission.email],
      ...message,
    }),
    signal: AbortSignal.timeout(8000),
  });
  return response.ok;
}
