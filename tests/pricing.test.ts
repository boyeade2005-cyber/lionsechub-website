import { expect, it } from 'vitest';
import {
  allocateInstallments,
  quoteTuition,
  MAX_RATE_AGE,
  type Rate,
} from '../src/lib/pricing';
import { plans, programmes } from '../src/data/academy';
const now = 1800000000000,
  base = 35000000;
const eur: Rate = {
  currency: 'EUR',
  numerator: 1n,
  denominator: 1600n,
  timestamp: now,
};
it('preserves Nigerian base', () =>
  expect(quoteTuition(base, 'NG', 'NGN').amount).toBe(base));
it('adds 30 percent for France', () =>
  expect(quoteTuition(base, 'FR', 'NGN').amount).toBe(45500000));
it('does not surcharge other EUR countries', () =>
  expect(quoteTuition(base, 'DE', 'EUR', eur, now).amount).toBe(21875));
it('converts and rounds half up', () =>
  expect(quoteTuition(base, 'FR', 'EUR', eur, now).amount).toBe(28438));
it('reconciles each installment schedule', () => {
  for (const [id, schedules] of Object.entries(plans)) {
    const price = programmes.find((p) => p.id === id)!.baseMinor;
    const final = quoteTuition(price, 'FR', 'EUR', eur, now).amount;
    for (const plan of Object.values(schedules)) {
      expect(allocateInstallments(price, price, plan)).toEqual(plan);
      expect(
        allocateInstallments(price, final, plan).reduce(
          (sum, part) => sum + part.amount,
          0,
        ),
      ).toBe(final);
    }
  }
});
it('falls back on missing rates', () =>
  expect(quoteTuition(base, 'FR', 'EUR')).toMatchObject({
    amount: 45500000,
    currency: 'NGN',
    fallback: 'missing',
  }));
it('falls back on stale rates', () =>
  expect(
    quoteTuition(base, 'NG', 'EUR', eur, now + MAX_RATE_AGE + 1).fallback,
  ).toBe('stale'));
it('falls back on unsupported currencies', () =>
  expect(quoteTuition(base, 'NG', 'XYZ').fallback).toBe('unsupported'));
it('publishes every professional programme with transparent tuition', () => {
  expect(new Set(programmes.map((p) => p.id)).size).toBe(53);
  expect(
    ['available', 'upcoming', 'research'].map(
      (status) => programmes.filter((p) => p.status === status).length,
    ),
  ).toEqual([50, 0, 3]);
});
