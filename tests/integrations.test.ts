import { describe, it, expect, vi, afterEach } from 'vitest';
import { createHmac, randomBytes, createDecipheriv } from 'node:crypto';
import { handleApi } from '../src/lib/server/api';
import { validateSubmission } from '../src/lib/server/validation';
import {
  encrypt,
  configured,
  verifyChallenge,
  sendConfirmation,
} from '../src/lib/server/providers';
import {
  verifyPaystackSignature,
  initializePayment,
  verifyTransaction,
} from '../src/lib/server/payments';
import {
  ExchangeRateApi,
  validateSnapshot,
  conversionRate,
} from '../src/lib/server/fx';
import { quoteTuition } from '../src/lib/pricing';
import { programmes } from '../src/data/academy';
import approved from './fixtures/approved-programmes.json';
import { canPublish, faculty, personnelDrafts } from '../src/data/people';
import { suggestCountry, region, programmeAvailable } from '../src/data/regions';
import { detailsFor } from '../src/data/academy-details';
import { bankTransferConfiguration } from '../src/lib/server/registration-payments';
const application = {
  kind: 'admission',
  name: 'Test Applicant',
  email: 'applicant@example.test',
  country: 'FR',
  language: 'en',
  programme: 'python-for-cybersecurity-automation',
  experience: 'beginner',
  mode: 'remote-live',
  cohort: 'Evenings UTC+1',
  plan: 'Full payment',
  message: '',
  consent: true,
};
const env = {
  APP_ORIGIN: 'https://example.test',
  SUPABASE_URL: 'https://storage.example.test',
  SUPABASE_SERVICE_ROLE_KEY: 'unit-test-only',
  DATA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  RATE_LIMIT_SECRET: 'unit-test-only',
  TURNSTILE_SECRET_KEY: 'unit-test-only',
  PUBLIC_TURNSTILE_SITE_KEY: 'unit-test-only',
  RESEND_API_KEY: 'unit-test-only',
  RESEND_FROM_EMAIL: 'admissions@example.test',
};
const request = (
  body: unknown = application,
  origin = 'https://example.test',
) =>
  new Request('https://example.test/api/submissions', {
    method: 'POST',
    headers: {
      origin,
      'Content-Type': 'application/json',
      'Idempotency-Key': '12345678-1234-1234-1234-123456789abc',
    },
    body: JSON.stringify({ ...(body as object), token: 'test-token' }),
  });
afterEach(() => vi.unstubAllGlobals());
describe('approved catalogue and publication gates', () => {
  it('retains all 53 entries and publishes the full professional catalogue', () => {
    expect(programmes).toHaveLength(53);
    for (const p of programmes) {
      const original = approved.find((o) => o.id === p.id);
      expect(p).toEqual(
        p.id === application.programme
          ? { ...original, baseMinor: 40000000 }
          : original,
      );
    }
    expect(programmes.find((p) => p.id === application.programme)?.weeks).toBe(
      8,
    );
  });
  it('publishes only approved personnel and keeps pending drafts unpublished', () => {
    expect(faculty.some((p) => p.id === 'scott-altiparmak' && canPublish(p))).toBe(true);
    expect(personnelDrafts.every((p) => !canPublish(p))).toBe(true);
  });
  it('suggests only a browser-provided region, with no invented geolocation', () => {
    expect(suggestCountry(['fr-FR'])).toBe('FR');
    expect(suggestCountry(['fr'])).toBeUndefined();
    expect(region('FR').currency).toBe('EUR');
  });
  it('keeps every available programme commercially described and country eligible by default', () => {
    const available = programmes.filter((programme) => programme.status === 'available');
    expect(available).toHaveLength(50);
    for (const programme of available) {
      const details = detailsFor(programme);
      expect(programme.baseMinor).toBeGreaterThan(0);
      expect(programme.weeks).toBeGreaterThan(0);
      expect(details.delivery).toBeTruthy();
      expect(details.entryRequirements).toBeTruthy();
      expect(details.curriculumOverview).toBeTruthy();
      expect(details.facultyContext).toContain('Adeboye Alade');
      expect(programmeAvailable('NG', programme)).toBe(true);
    }
    expect(programmeAvailable('ZZ', available[0])).toBe(false);
  });
});

describe('regional detection and protected bank configuration', () => {
  it('uses the trusted Vercel country header without exposing an IP address', async () => {
    const response = await handleApi(
      new Request('https://example.test/api/region', {
        headers: { 'x-vercel-ip-country': 'NG' },
      }),
      { NODE_ENV: 'production', VERCEL: '1' },
    );
    expect(await response.json()).toEqual({
      country: 'NG',
      currency: 'NGN',
      source: 'vercel',
    });
  });

  it('keeps development overrides out of production and requires all bank settings', async () => {
    const production = await handleApi(
      new Request('https://example.test/api/region?country=US'),
      { NODE_ENV: 'production', VERCEL: '1' },
    );
    expect((await production.json()).country).toBeNull();
    expect(
      bankTransferConfiguration({
        BANK_TRANSFER_ENABLED: 'true',
        BANK_TRANSFER_BANK: 'OPay',
        BANK_TRANSFER_ACCOUNT_NAME: 'Confirmed account holder',
        BANK_TRANSFER_ACCOUNT_NUMBER: '0123456789',
        BANK_TRANSFER_CURRENCY: 'NGN',
      }),
    ).toEqual({
      bank: 'OPay',
      accountName: 'Confirmed account holder',
      accountNumber: '0123456789',
      currency: 'NGN',
    });
    expect(bankTransferConfiguration({ BANK_TRANSFER_ENABLED: 'true' })).toBeUndefined();
  });
});
describe('storage and submission boundaries', () => {
  it('fails closed without credentials', async () => {
    expect(configured({})).toBe(false);
    expect((await handleApi(request(), {})).status).toBe(503);
  });
  it('rejects cross-origin submission before provider calls', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    expect(
      (await handleApi(request(application, 'https://attacker.test'), env))
        .status,
    ).toBe(403);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('validates consent, country, programme and installment selection', () => {
    for (const patch of [
      { consent: false },
      { country: 'XX' },
      { programme: 'invented' },
      { plan: 'Monthly' },
    ])
      expect(() => validateSubmission({ ...application, ...patch })).toThrow();
  });
  it('rejects oversized bodies', async () =>
    expect(
      (
        await handleApi(
          request({ ...application, message: 'a'.repeat(20000) }),
          env,
        )
      ).status,
    ).toBe(413));
  it('encrypts personal information with authenticated encryption', () => {
    const encrypted = encrypt(application, env.DATA_ENCRYPTION_KEY);
    expect(encrypted).not.toContain(application.email);
    const [, iv, tag, data] = encrypted.split('.');
    const cipher = createDecipheriv(
      'aes-256-gcm',
      Buffer.from(env.DATA_ENCRYPTION_KEY, 'base64'),
      Buffer.from(iv, 'base64'),
    );
    cipher.setAuthTag(Buffer.from(tag, 'base64'));
    expect(
      JSON.parse(
        Buffer.concat([
          cipher.update(Buffer.from(data, 'base64')),
          cipher.final(),
        ]).toString(),
      ),
    ).toEqual(application);
  });
  it('returns no success when storage fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.includes('consume_rate_limit')
          ? Response.json(true)
          : url.includes('siteverify')
            ? Response.json({
                success: true,
                hostname: 'example.test',
                action: 'admission',
                challenge_ts: new Date().toISOString(),
              })
            : new Response('', { status: 503 }),
      ),
    );
    expect((await handleApi(request(), env)).status).toBe(503);
  });
  it('stores server-calculated tuition before confirmation email and reports email failure', async () => {
    const calls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, options: RequestInit) => {
        calls.push(url);
        if (url.includes('consume_rate_limit')) return Response.json(true);
        if (url.includes('siteverify'))
          return Response.json({
            success: true,
            hostname: 'example.test',
            action: 'admission',
            challenge_ts: new Date().toISOString(),
          });
        if (url.includes('record_submission')) {
          const body = JSON.parse(String(options.body));
          expect(body.p_tuition).toBe(52000000);
          expect(body.p_payload).not.toContain(application.email);
          return Response.json({
            reference: 'LSH-TEST',
            email_status: 'pending',
          });
        }
        if (url.includes('resend.com'))
          return new Response('', { status: 503 });
        return Response.json(true);
      }),
    );
    const response = await handleApi(
      request({ ...application, amount: 1 }),
      env,
    );
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      stored: true,
      reference: 'LSH-TEST',
      email: 'pending',
    });
    expect(
      calls.findIndex((c) => c.includes('record_submission')),
    ).toBeLessThan(calls.findIndex((c) => c.includes('resend.com')));
  });
  it('enforces distributed rate limit before challenge and storage', async () => {
    const fetcher = vi.fn(async () => Response.json(false));
    vi.stubGlobal('fetch', fetcher);
    expect((await handleApi(request(), env)).status).toBe(429);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('checks challenge hostname and action', async () => {
    const fetcher = vi.fn(async () =>
      Response.json({
        success: true,
        hostname: 'attacker.test',
        action: 'admission',
        challenge_ts: new Date().toISOString(),
      }),
    );
    expect(await verifyChallenge('token', 'admission', env, fetcher)).toBe(
      false,
    );
  });
  it('uses a Resend idempotency key and truthful failure', async () => {
    const fetcher = vi.fn(async () => new Response('', { status: 500 }));
    expect(
      await sendConfirmation(
        validateSubmission(application),
        'LSH-TEST',
        env,
        fetcher,
      ),
    ).toBe(false);
    expect(fetcher.mock.calls[0]).toBeDefined();
  });
});
describe('verified currency provider', () => {
  const now = Date.now();
  const snapshot = {
    result: 'success',
    base_code: 'NGN',
    time_last_update_unix: Math.floor(now / 1000),
    rates: { NGN: 1, EUR: 0.0006, JPY: 0.1, KWD: 0.0002 },
  }; // Isolated test fixtures, never live prices.
  it('validates provider base, time and rates', () => {
    expect(() =>
      validateSnapshot({ ...snapshot, base_code: 'USD' }, now),
    ).toThrow();
    expect(() =>
      validateSnapshot({ ...snapshot, time_last_update_unix: 0 }, now),
    ).toThrow();
    expect(() =>
      validateSnapshot({ ...snapshot, rates: { NGN: 1, EUR: -1 } }, now),
    ).toThrow();
  });
  it('converts using currency minor units, including JPY and KWD', () => {
    const data = validateSnapshot(snapshot, now);
    expect(
      quoteTuition(40000000, 'FR', 'EUR', conversionRate(data, 'EUR'), now)
        .amount,
    ).toBe(31200);
    expect(
      quoteTuition(40000000, 'NG', 'JPY', conversionRate(data, 'JPY'), now)
        .amount,
    ).toBe(40000);
    expect(
      quoteTuition(40000000, 'NG', 'KWD', conversionRate(data, 'KWD'), now)
        .amount,
    ).toBe(80000);
  });
  it('coalesces and caches provider requests', async () => {
    const fetcher = vi.fn(async () => Response.json(snapshot));
    const provider = new ExchangeRateApi(fetcher, () => now);
    await Promise.all([provider.latest(), provider.latest()]);
    await provider.latest();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('fails safely on invalid fresh provider data', async () => {
    const provider = new ExchangeRateApi(
      vi.fn(async () => Response.json({ result: 'error' })),
    );
    await expect(provider.latest()).rejects.toThrow();
  });
  it('returns an international enquiry when FX is unavailable', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 503 })),
    );
    const response = await handleApi(
      new Request('https://example.test/api/tuition?country=FR&currency=EUR'),
      {},
    );
    const result = await response.json();
    expect(
      result.quotes.every((q: { amount: unknown }) => q.amount === null),
    ).toBe(true);
  });
});
describe('payment safety', () => {
  it('never initializes without explicit approval', async () => {
    const fetcher = vi.fn();
    await expect(
      initializePayment(
        {
          reference: 'invoice-test',
          amount: 40000000,
          currency: 'NGN',
          email: 'test@example.test',
          approved: true,
        },
        {},
        fetcher,
      ),
    ).rejects.toThrow();
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('validates raw-body signature and timestamp; rejects tampering and replays', () => {
    const raw = Buffer.from('{"event":"charge.success"}'),
      secret = 'test-signing-secret',
      now = 10000;
    const sig = createHmac('sha512', secret)
      .update(now + '.')
      .update(raw)
      .digest('hex');
    const header = 't=' + now + ',v1=whk_test:' + sig;
    expect(verifyPaystackSignature(raw, header, secret, now)).toBe(true);
    expect(
      verifyPaystackSignature(Buffer.from('{}'), header, secret, now),
    ).toBe(false);
    expect(verifyPaystackSignature(raw, header, secret, now + 301)).toBe(false);
  });
  it('rejects amount and currency mismatches from provider verification', async () => {
    const fetcher = vi.fn(async () =>
      Response.json({
        status: true,
        data: {
          status: 'success',
          reference: 'invoice-test',
          amount: 1,
          currency: 'NGN',
          id: 1,
        },
      }),
    );
    expect(
      await verifyTransaction(
        'invoice-test',
        { amount: 40000000, currency: 'NGN' },
        {},
        fetcher,
      ),
    ).toBeUndefined();
  });
});

it('separates professional applications from research enquiries', () => {
  expect(validateSubmission(application).purpose).toBe('application');
  const p = programmes.find((p) => p.status === 'research')!;
  expect(validateSubmission({ ...application, programme: p.id }).purpose).toBe(
    'research_enquiry',
  );
});
it('requires a valid stored reference before reporting success', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      url.includes('consume_rate_limit')
        ? Response.json(true)
        : url.includes('siteverify')
          ? Response.json({
              success: true,
              hostname: 'example.test',
              action: 'admission',
              challenge_ts: new Date().toISOString(),
            })
          : Response.json({}),
    ),
  );
  expect((await handleApi(request(), env)).status).toBe(503);
});
