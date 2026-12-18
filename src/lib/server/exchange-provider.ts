import type { Currency, Rate } from '../pricing';
import { exchangeProvider, conversionRate } from './fx';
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
