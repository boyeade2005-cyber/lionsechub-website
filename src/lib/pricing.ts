import { regionalPolicy } from '../data/regions.js';
export const MAX_RATE_AGE = 48 * 60 * 60 * 1000;
export const currencies = [
  'NGN',
  'EUR',
  'USD',
  'GBP',
  'CAD',
  'AUD',
  'JPY',
  'INR',
  'AED',
  'GHS',
  'ZAR',
  'CNY',
  'SGD',
  'CHF',
  'BRL',
  'KES',
  'EGP',
  'SAR',
  'KRW',
  'KWD',
] as const;
export type Currency = (typeof currencies)[number];
export type Rate = {
  currency: Currency;
  numerator: bigint;
  denominator: bigint;
  timestamp: number;
};
export type Installment = { week: number; amount: number };
type Quote = {
  amount: number;
  currency: Currency;
  multiplier: number;
  rateTimestamp?: number;
  fallback?: 'missing' | 'stale' | 'unsupported';
};
function integer(value: number) {
  if (!Number.isSafeInteger(value) || value < 0)
    throw RangeError('Invalid minor units');
  return BigInt(value);
}
function divide(value: bigint, denominator: bigint) {
  const result = Number((value + denominator / 2n) / denominator);
  integer(result);
  return result;
}
export function quoteTuition(
  base: number,
  country: string,
  display: string,
  rate?: Rate,
  now = Date.now(),
): Quote {
  const multiplier = regionalPolicy[country.toUpperCase()] ?? 100;
  const amount = divide(integer(base) * BigInt(multiplier), 100n);
  const ngn: Quote = { amount, currency: 'NGN', multiplier };
  if (display === 'NGN') return ngn;
  if (!currencies.some((currency) => currency === display))
    return { ...ngn, fallback: 'unsupported' };
  if (
    !rate ||
    rate.currency !== display ||
    rate.numerator <= 0n ||
    rate.denominator <= 0n
  )
    return { ...ngn, fallback: 'missing' };
  if (
    !Number.isFinite(rate.timestamp) ||
    rate.timestamp > now ||
    now - rate.timestamp > MAX_RATE_AGE
  )
    return { ...ngn, fallback: 'stale' };
  return {
    ...ngn,
    amount: divide(integer(amount) * rate.numerator, rate.denominator),
    currency: rate.currency,
    rateTimestamp: rate.timestamp,
  };
}
export function allocateInstallments(
  base: number,
  final: number,
  plan: readonly Installment[],
) {
  if (base <= 0 || plan.reduce((sum, part) => sum + part.amount, 0) !== base)
    throw RangeError('Schedule must equal tuition');
  let cumulative = 0n,
    allocated = 0;
  return plan.map(({ week, amount }) => {
    cumulative += integer(amount);
    const total = divide(cumulative * integer(final), integer(base));
    const part = { week, amount: total - allocated };
    allocated = total;
    return part;
  });
}
const moneyFormats = new Map<
  Currency,
  { format: Intl.NumberFormat; divisor: number }
>();
export function formatMoney(amount: number, currency: Currency) {
  let entry = moneyFormats.get(currency);
  if (!entry) {
    const format = new Intl.NumberFormat('en', { style: 'currency', currency });
    entry = {
      format,
      divisor: 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2),
    };
    moneyFormats.set(currency, entry);
  }
  return entry.format.format(amount / entry.divisor);
}
