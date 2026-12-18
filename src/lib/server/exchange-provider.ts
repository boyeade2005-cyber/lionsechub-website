import type { Currency, Rate } from '../pricing.js';
import { exchangeProvider, conversionRate } from './fx.js';
export interface ExchangeRateProvider {
  rateFor(currency: Currency): Promise<Rate | undefined>;
}
export const verifiedRates: ExchangeRateProvider = {
  async rateFor(currency) {
    try {
      return conversionRate(await exchangeProvider.latest(), currency);
    } catch {
      return undefined;
    }
  },
};
