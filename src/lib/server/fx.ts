import { MAX_RATE_AGE, type Currency, type Rate } from '../pricing.js';
export interface ExchangeSnapshot {
  timestamp: number;
  rates: Record<string, number>;
}
export interface ExchangeProvider {
  latest(): Promise<ExchangeSnapshot>;
}
export function validateSnapshot(
  raw: unknown,
  now = Date.now(),
): ExchangeSnapshot {
  const value = raw as Record<string, unknown>;
  const base = value.base_code ?? value.base;
  const timestamp =
    typeof value.time_last_update_unix === 'number'
      ? value.time_last_update_unix * 1000
      : typeof value.date === 'string'
        ? Date.parse(value.date + 'T23:59:59Z')
        : NaN;
  if (
    !value ||
    (value.result !== undefined && value.result !== 'success') ||
    base !== 'NGN' ||
    !Number.isFinite(timestamp) ||
    !value.rates ||
    typeof value.rates !== 'object'
  )
    throw Error('Invalid exchange response');
  if (timestamp > now + 60000 || now - timestamp > MAX_RATE_AGE)
    throw Error('Stale exchange response');
  const rates = { NGN: 1, ...(value.rates as Record<string, number>) };
  if (
    rates.NGN !== 1 ||
    Object.entries(rates).some(
      ([k, v]) =>
        !/^[A-Z]{3}$/.test(k) ||
        typeof v !== 'number' ||
        !Number.isFinite(v) ||
        v <= 0 ||
        v > 1000000,
    )
  )
    throw Error('Invalid exchange rates');
  return { timestamp, rates };
}
export class ExchangeRateApi implements ExchangeProvider {
  private cached?: ExchangeSnapshot;
  private pending?: Promise<ExchangeSnapshot>;
  constructor(
    private request: typeof fetch = (...args: Parameters<typeof fetch>) => fetch(...args),
    private clock = Date.now,
  ) {}
  async latest(): Promise<ExchangeSnapshot> {
    if (
      this.cached &&
      this.clock() - this.cached.timestamp < 24 * 60 * 60 * 1000
    )
      return this.cached;
    if (this.pending) return this.pending;
    this.pending = (async () => {
      try {
        const response = await this.request(
          'https://api.frankfurter.app/latest?from=NGN',
          { signal: AbortSignal.timeout(8000) },
        );
        if (!response.ok) throw Error('Exchange provider unavailable');
        return (this.cached = validateSnapshot(
          await response.json(),
          this.clock(),
        ));
      } catch (error) {
        if (this.cached && this.clock() - this.cached.timestamp <= MAX_RATE_AGE)
          return this.cached;
        throw error;
      } finally {
        this.pending = undefined;
      }
    })();
    return this.pending;
  }
}
export function conversionRate(
  snapshot: ExchangeSnapshot,
  currency: Currency,
): Rate | undefined {
  const value = snapshot.rates[currency];
  if (!value) return;
  const digits =
    new Intl.NumberFormat('en', {
      style: 'currency',
      currency,
    }).resolvedOptions().maximumFractionDigits ?? 2;
  const [mantissa, exp = '0'] = value.toString().toLowerCase().split('e');
  const [whole, fraction = ''] = mantissa.split('.');
  let numerator = BigInt(whole + fraction),
    denominator = 10n ** BigInt(fraction.length);
  const exponent = Number(exp) + digits - 2;
  if (exponent >= 0) numerator *= 10n ** BigInt(exponent);
  else denominator *= 10n ** BigInt(-exponent);
  return { currency, numerator, denominator, timestamp: snapshot.timestamp };
}
export const exchangeProvider = new ExchangeRateApi();
