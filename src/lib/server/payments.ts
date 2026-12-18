import { createHmac, timingSafeEqual } from 'node:crypto';
import { HttpError } from './validation.js';
import type { Environment } from './providers.js';
export function verifyPaystackSignature(
  raw: Uint8Array,
  header: string,
  secret: string,
  now = Math.floor(Date.now() / 1000),
) {
  const fields = header.split(',').map((s) => s.trim());
  const times = fields.filter((s) => s.startsWith('t='));
  if (times.length !== 1 || !/^t=\d+$/.test(times[0])) return false;
  const timestamp = times[0].slice(2);
  if (Math.abs(now - Number(timestamp)) > 300) return false;
  const expected = createHmac('sha512', secret)
    .update(timestamp + '.')
    .update(raw)
    .digest();
  return fields
    .filter((s) => s.startsWith('v1='))
    .some((s) => {
      const hex = s.slice(s.indexOf(':') + 1);
      return (
        /^[0-9a-f]{128}$/.test(hex) &&
        timingSafeEqual(expected, Buffer.from(hex, 'hex'))
      );
    });
}
export async function verifyTransaction(
  reference: string,
  expected: { amount: number; currency: string },
  env: Environment,
  request: typeof fetch = fetch,
) {
  if (!/^[A-Za-z0-9_-]{8,100}$/.test(reference))
    throw new HttpError(422, 'invalid_reference');
  const response = await request(
    'https://api.paystack.co/transaction/verify/' +
      encodeURIComponent(reference),
    {
      headers: { Authorization: 'Bearer ' + env.PAYSTACK_SECRET_KEY },
      signal: AbortSignal.timeout(10000),
    },
  );
  const result = (await response.json()) as {
    status: boolean;
    data: {
      status: string;
      reference: string;
      amount: number;
      currency: string;
      id: number;
    };
  };
  return response.ok &&
    result.status &&
    result.data.status === 'success' &&
    result.data.reference === reference &&
    result.data.amount === expected.amount &&
    result.data.currency === expected.currency
    ? result.data.id
    : undefined;
}
export async function initializePayment(
  invoice: {
    reference: string;
    amount: number;
    currency: string;
    email: string;
    approved: boolean;
  },
  env: Environment,
  request: typeof fetch = fetch,
) {
  if (
    env.PAYMENTS_LIVE_ENABLED !== 'true' ||
    !env.PAYSTACK_SECRET_KEY ||
    !invoice.approved
  )
    throw new HttpError(503, 'payments_disabled');
  if (
    !Number.isSafeInteger(invoice.amount) ||
    invoice.amount <= 0 ||
    invoice.currency !== 'NGN'
  )
    throw new HttpError(422, 'invalid_invoice');
  const response = await request(
    'https://api.paystack.co/transaction/initialize',
    {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + env.PAYSTACK_SECRET_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: invoice.email,
        amount: invoice.amount,
        currency: invoice.currency,
        reference: invoice.reference,
        callback_url: env.APP_ORIGIN + '/academy/admissions',
      }),
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!response.ok) throw new HttpError(503, 'payment_provider_unavailable');
  const body = (await response.json()) as {
    status: boolean;
    data?: { authorization_url: string };
  };
  if (
    !body.status ||
    !body.data?.authorization_url.startsWith('https://checkout.paystack.com/')
  )
    throw new HttpError(503, 'payment_provider_unavailable');
  return body.data.authorization_url;
}
