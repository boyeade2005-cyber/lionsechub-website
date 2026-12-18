import { randomUUID } from 'node:crypto';
import { programmes, plans } from '../../data/academy.js';
import {
  quoteTuition,
  allocateInstallments,
  type Currency,
  type Rate,
} from '../pricing.js';
import {
  countryCodes,
  programmeAvailable,
  region,
  regionalPriceMatrix,
} from '../../data/regions.js';
import { exchangeProvider, conversionRate } from './fx.js';
import { HttpError, validateSubmission } from './validation.js';
import { validateRegistration } from './validation.js';
import {
  configured,
  encrypt,
  fingerprint,
  sendConfirmation,
  SupabaseStore,
  verifyChallenge,
  type Environment,
} from './providers.js';
import { verifyPaystackSignature, verifyTransaction } from './payments.js';
import { handleCommandApi } from './command-api.js';
import { handleAtlasApi } from './atlas-api.js';
import {
  campaignProgrammes,
  campaignRegistrationOpen,
  january2027Campaign,
} from '../../data/campaigns.js';
import {
  bankTransferConfiguration,
  deletePrivateReceipt,
  parseNairaAmount,
  validateAndUploadReceipt,
} from './registration-payments.js';
import {
  sendReceiptReviewNotification,
  sendRegistrationEmails,
} from './registration-mail.js';
export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
export async function limitedBody(request: Request, max = 16384) {
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > max) {
      await reader.cancel();
      throw new HttpError(413, 'request_too_large');
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}
export async function handleApi(
  request: Request,
  env: Environment = process.env,
) {
  try {
    const url = new URL(request.url),
      path = url.pathname;
    if (path.startsWith('/api/command')) return await handleCommandApi(request, env);
    if (path.startsWith('/api/atlas')) return await handleAtlasApi(request, env);
    if (path === '/api/config' && request.method === 'GET')
      return json({
        admissions: configured(env),
        siteKey: configured(env) ? env.PUBLIC_TURNSTILE_SITE_KEY : null,
        payments: false,
        registration: configured(env),
        bankTransferAvailable: Boolean(bankTransferConfiguration(env)),
      });
    if (path === '/api/region' && request.method === 'GET') {
      const headerCountry = request.headers
        .get('x-vercel-ip-country')
        ?.trim()
        .toUpperCase();
      const testCountry =
        env.NODE_ENV !== 'production' && env.VERCEL !== '1'
          ? url.searchParams.get('country')?.trim().toUpperCase()
          : undefined;
      const country =
        (headerCountry && countryCodes.includes(headerCountry)
          ? headerCountry
          : undefined) ??
        (testCountry && countryCodes.includes(testCountry) ? testCountry : undefined);
      return json({
        country: country ?? null,
        currency: country ? region(country).currency : null,
        source: headerCountry === country ? 'vercel' : country ? 'development_override' : 'unavailable',
      });
    }
    if (path === '/api/tuition' && request.method === 'GET') {
      const country = url.searchParams.get('country') ?? 'NG';
      if (!countryCodes.includes(country))
        throw new HttpError(422, 'invalid_region');
      // Currency is derived from billing country. The query parameter remains
      // tolerated for older clients but can no longer override the country.
      const currency = region(country).currency;
      let rate: Rate | undefined;
      try {
        if (currency !== 'NGN')
          rate = conversionRate(
            await exchangeProvider.latest(),
            currency as Currency,
          );
      } catch {
        /* Return a truthful enquiry state. */
      }
      const selected = programmes.filter(
        (p) =>
          !url.searchParams.has('programme') ||
          p.id === url.searchParams.get('programme'),
      );
      if (!selected.length) throw new HttpError(422, 'invalid_programme');
      const quotes = selected.map((p) => {
        const eligible = programmeAvailable(country, p);
        const q = quoteTuition(
          regionalPriceMatrix[country]?.[p.id] ?? p.baseMinor,
          country,
          currency,
          rate,
        );
        return {
          id: p.id,
          status: p.status,
          eligible,
          amount: !eligible || q.fallback ? null : q.amount,
          currency: !eligible || q.fallback ? null : q.currency,
          rateTimestamp: q.rateTimestamp ?? null,
          plans: !eligible || q.fallback
            ? {}
            : Object.fromEntries(
                Object.entries(plans[p.id as keyof typeof plans] ?? {}).map(
                  ([name, plan]) => [
                    name,
                    allocateInstallments(p.baseMinor, q.amount, plan),
                  ],
                ),
              ),
        };
      });
      return json({
        country,
        quotes,
        chargeCurrency: 'NGN',
        estimated: currency !== 'NGN',
        taxes:
          'Tax treatment and final payment terms are confirmed in your admission offer.',
        source: currency === 'NGN' ? null : 'https://www.frankfurter.app/',
      });
    }
    if (path === '/api/registrations' && request.method === 'POST') {
      if (!configured(env)) throw new HttpError(503, 'registration_unavailable');
      if (
        request.headers.get('origin') !== env.APP_ORIGIN ||
        !request.headers.get('content-type')?.startsWith('application/json')
      )
        throw new HttpError(403, 'invalid_origin');
      const data = JSON.parse(
        Buffer.from(await limitedBody(request, 32768)).toString('utf8'),
      ) as Record<string, unknown>;
      const registration = validateRegistration(data);
      if (!campaignRegistrationOpen(january2027Campaign))
        throw new HttpError(410, 'registration_closed');
      const id = request.headers.get('idempotency-key') ?? '';
      if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(
          id,
        )
      )
        throw new HttpError(422, 'invalid_request_id');
      const store = new SupabaseStore(env);
      const ip =
        env.VERCEL === '1'
          ? (request.headers.get('x-vercel-forwarded-for')?.split(',')[0] ?? 'unknown')
          : 'local';
      if (
        !(await store.rpc<boolean>('consume_rate_limit', {
          p_key: fingerprint(ip, env.RATE_LIMIT_SECRET!),
          p_limit: 5,
          p_window: 900,
        }))
      )
        throw new HttpError(429, 'rate_limited');
      if (!(await verifyChallenge(String(data.token ?? ''), 'registration', env)))
        throw new HttpError(422, 'challenge_failed');
      const programme = campaignProgrammes(january2027Campaign).find(
        (item) => item.id === registration.programme,
      );
      if (!programme) throw new HttpError(422, 'invalid_campaign_programme');
      const tuition = quoteTuition(
        regionalPriceMatrix[registration.country]?.[programme.id] ?? programme.baseMinor,
        registration.country,
        'NGN',
      ).amount;
      const reference = 'LSH-REG-' + randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase();
      const invoiceReference = 'LSH-INV-' + randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase();
      const stored = await store.rpc<{
        reference: string;
        invoice_reference: string;
        email_status: string;
      }>('record_registration', {
        p_key: id,
        p_fingerprint: fingerprint(JSON.stringify(registration), env.RATE_LIMIT_SECRET!),
        p_reference: reference,
        p_invoice_reference: invoiceReference,
        p_campaign: registration.campaign,
        p_programme: registration.programme,
        p_country: registration.country,
        p_payload: encrypt(registration, env.DATA_ENCRYPTION_KEY!),
        p_tuition: tuition,
        p_retention_days: 90,
      });
      if (!stored?.reference || !stored.invoice_reference)
        throw new HttpError(503, 'registration_storage_unavailable');
      let email = stored.email_status === 'sent';
      try {
        const sent = await sendRegistrationEmails(
          registration,
          stored.reference,
          stored.invoice_reference,
          env,
        );
        email = sent.student;
        if (email)
          await store.rpc('set_registration_email_status', {
            p_reference: stored.reference,
            p_status: 'sent',
          });
      } catch {
        /* Registration remains stored; the acknowledgement can be retried by Command. */
      }
      return json(
        {
          stored: true,
          registrationReference: stored.reference,
          invoiceReference: stored.invoice_reference,
          email: email ? 'sent' : 'pending',
          payment: 'awaiting_invoice_approval',
          access: 'not_granted',
        },
        201,
      );
    }
    if (path === '/api/registrations/checkout' && request.method === 'GET') {
      const reference = url.searchParams.get('registration') ?? '';
      if (!/^LSH-REG-[A-Z0-9]{8,32}$/.test(reference))
        throw new HttpError(422, 'invalid_registration_reference');
      const bank = bankTransferConfiguration(env);
      if (!bank) throw new HttpError(503, 'bank_transfer_unavailable');
      const checkout = await new SupabaseStore(env).rpc<{
        registrationReference: string;
        invoiceReference: string;
        amount: number;
        currency: 'NGN';
        state: 'approved';
      } | null>('registration_checkout', { p_registration_reference: reference });
      if (!checkout) throw new HttpError(409, 'invoice_awaiting_approval');
      return json({ checkout, bank, paymentReference: checkout.invoiceReference });
    }
    if (path === '/api/registrations/payment-receipt' && request.method === 'POST') {
      if (!configured(env)) throw new HttpError(503, 'registration_unavailable');
      if (request.headers.get('origin') !== env.APP_ORIGIN)
        throw new HttpError(403, 'invalid_origin');
      const length = Number(request.headers.get('content-length') ?? 0);
      if (length > 5 * 1024 * 1024 + 32768) throw new HttpError(413, 'receipt_too_large');
      const form = await request.formData();
      const registrationReference = String(form.get('registration') ?? '');
      if (!/^LSH-REG-[A-Z0-9]{8,32}$/.test(registrationReference))
        throw new HttpError(422, 'invalid_registration_reference');
      const transactionReference = String(form.get('transactionReference') ?? '').trim();
      if (!/^[A-Za-z0-9._:/-]{6,100}$/.test(transactionReference))
        throw new HttpError(422, 'invalid_transaction_reference');
      const amount = parseNairaAmount(form.get('amount'));
      const file = form.get('receipt');
      if (!(file instanceof File)) throw new HttpError(422, 'receipt_required');
      const store = new SupabaseStore(env);
      const ip =
        env.VERCEL === '1'
          ? (request.headers.get('x-vercel-forwarded-for')?.split(',')[0] ?? 'unknown')
          : 'local';
      if (
        !(await store.rpc<boolean>('consume_rate_limit', {
          p_key: fingerprint('receipt:' + ip, env.RATE_LIMIT_SECRET!),
          p_limit: 3,
          p_window: 900,
        }))
      )
        throw new HttpError(429, 'rate_limited');
      const checkout = await store.rpc<{
        registrationReference: string;
        invoiceReference: string;
        amount: number;
        currency: 'NGN';
      } | null>('registration_checkout', { p_registration_reference: registrationReference });
      if (!checkout) throw new HttpError(409, 'invoice_awaiting_approval');
      const uploaded = await validateAndUploadReceipt(file, registrationReference, env);
      const paymentReference = 'LSH-PAY-' + randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase();
      try {
        await store.rpc('record_payment_submission', {
          p_reference: paymentReference,
          p_registration_reference: registrationReference,
          p_invoice_reference: checkout.invoiceReference,
          p_transaction_reference: transactionReference,
          p_amount: amount,
          p_currency: 'NGN',
          p_receipt_object_path: uploaded.objectPath,
          p_receipt_sha256: uploaded.digest,
          p_receipt_content_type: uploaded.contentType,
          p_receipt_size: uploaded.size,
        });
      } catch {
        await deletePrivateReceipt(uploaded.objectPath, env).catch(() => undefined);
        throw new HttpError(409, 'duplicate_or_invalid_payment_submission');
      }
      try {
        await sendReceiptReviewNotification(registrationReference, paymentReference, env);
      } catch {
        /* The receipt is stored; Command can still review it. */
      }
      return json({ received: true, paymentReference, state: 'submitted', access: 'not_granted' }, 201);
    }
    if (path === '/api/submissions' && request.method === 'POST') {
      if (!configured(env)) throw new HttpError(503, 'submissions_unavailable');
      if (
        request.headers.get('origin') !== env.APP_ORIGIN ||
        !request.headers.get('content-type')?.startsWith('application/json')
      )
        throw new HttpError(403, 'invalid_origin');
      const data = JSON.parse(
        Buffer.from(await limitedBody(request)).toString('utf8'),
      ) as Record<string, unknown>;
      const submission = validateSubmission(data);
      const id = request.headers.get('idempotency-key') ?? '';
      if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(
          id,
        )
      )
        throw new HttpError(422, 'invalid_request_id');
      const store = new SupabaseStore(env);
      // Vercel sets this header. Do not trust arbitrary X-Forwarded-For outside that proxy.
      const ip =
        env.VERCEL === '1'
          ? (request.headers.get('x-vercel-forwarded-for')?.split(',')[0] ??
            'unknown')
          : 'local';
      const allowed = await store.rpc<boolean>('consume_rate_limit', {
        p_key: fingerprint(ip, env.RATE_LIMIT_SECRET!),
        p_limit: 5,
        p_window: 900,
      });
      if (!allowed) throw new HttpError(429, 'rate_limited');
      if (
        !(await verifyChallenge(String(data.token ?? ''), submission.kind, env))
      )
        throw new HttpError(422, 'challenge_failed');
      const programme = programmes.find((p) => p.id === submission.programme);
      if (programme && !programmeAvailable(submission.country, programme))
        throw new HttpError(422, 'programme_unavailable_in_country');
      const quote = programme
        ? quoteTuition(programme.baseMinor, submission.country, 'NGN')
        : null;
      const reference = 'LSH-' + randomUUID().toUpperCase();
      const stored = await store.rpc<{
        reference: string;
        email_status: string;
      }>('record_submission', {
        p_key: id,
        p_fingerprint: fingerprint(
          JSON.stringify(submission),
          env.RATE_LIMIT_SECRET!,
        ),
        p_reference: reference,
        p_kind: submission.kind,
        p_programme: submission.programme ?? null,
        p_country: submission.country,
        p_payload: encrypt(submission, env.DATA_ENCRYPTION_KEY!),
        p_tuition: quote?.amount ?? null,
        p_retention_days: 90,
      });
      if (
        !stored ||
        typeof stored.reference !== 'string' ||
        !/^LSH-[A-Z0-9-]{4,50}$/.test(stored.reference)
      )
        throw new HttpError(503, 'storage_unavailable');
      let email = stored.email_status === 'sent';
      if (!email) {
        try {
          email = await sendConfirmation(submission, stored.reference, env);
          await store.rpc('set_email_status', {
            p_reference: stored.reference,
            p_status: email ? 'sent' : 'pending',
          });
        } catch {
          /* Stored application remains valid; retry from the outbox after configuration. */
        }
      }
      return json(
        {
          stored: true,
          reference: stored.reference,
          email: email ? 'sent' : 'pending',
          admission: 'pending_review',
          purpose: submission.purpose ?? 'enquiry',
        },
        201,
      );
    }
    if (path === '/api/paystack-webhook' && request.method === 'POST') {
      if (
        env.PAYMENTS_LIVE_ENABLED !== 'true' ||
        !env.PAYSTACK_WEBHOOK_SECRET ||
        !env.PAYSTACK_SECRET_KEY
      )
        throw new HttpError(503, 'payments_disabled');
      const raw = await limitedBody(request, 65536);
      if (
        !verifyPaystackSignature(
          raw,
          request.headers.get('paystack-signature') ?? '',
          env.PAYSTACK_WEBHOOK_SECRET,
        )
      )
        throw new HttpError(401, 'invalid_signature');
      const event = JSON.parse(Buffer.from(raw).toString('utf8')) as {
        event: string;
        data?: { reference?: string };
      };
      if (event.event !== 'charge.success') return json({ received: true });
      const reference = event.data?.reference ?? '';
      const store = new SupabaseStore(env);
      const invoice = await store.rpc<{
        amount: number;
        currency: string;
      } | null>('approved_invoice', { p_reference: reference });
      if (!invoice) throw new HttpError(422, 'unknown_invoice');
      const transaction = await verifyTransaction(reference, invoice, env);
      if (!transaction) throw new HttpError(422, 'payment_mismatch');
      const settled = await store.rpc<boolean>('settle_invoice', {
        p_reference: reference,
        p_transaction: String(transaction),
        p_amount: invoice.amount,
        p_currency: invoice.currency,
      });
      if (!settled) throw new HttpError(409, 'payment_conflict');
      return json({ received: true });
    }
    if (path.startsWith('/api/payments'))
      throw new HttpError(503, 'payments_disabled');
    return json({ code: 'not_found' }, 404);
  } catch (error) {
    if (error instanceof HttpError)
      return json({ code: error.code }, error.status);
    if (error instanceof SyntaxError)
      return json({ code: 'invalid_json' }, 400);
    return json({ code: 'service_unavailable' }, 503);
  }
}
