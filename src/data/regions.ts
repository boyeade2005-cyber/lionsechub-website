import type { Currency } from '../lib/pricing.js';
import type { Programme } from './academy.js';
export const countryCodes =
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'
    .split(' ')
    .filter((v, i, a) => a.indexOf(v) === i);
const euro =
  'AD AT AX BE BL CY DE EE ES FI FR GF GP GR HR IE IT LT LU LV MC ME MF MQ MT NL PM PT RE SI SK SM VA YT'.split(
    ' ',
  );
const money: Record<string, Currency> = {
  NG: 'NGN',
  GB: 'GBP',
  US: 'USD',
  CA: 'CAD',
  AU: 'AUD',
  JP: 'JPY',
  IN: 'INR',
  AE: 'AED',
  GH: 'GHS',
  ZA: 'ZAR',
  CN: 'CNY',
  SG: 'SGD',
  CH: 'CHF',
  BR: 'BRL',
  KE: 'KES',
  EG: 'EGP',
  SA: 'SAR',
  KR: 'KRW',
  KW: 'KWD',
};
const timeZoneCountries: Record<string, string> = {
  'Africa/Lagos': 'NG',
  'Africa/Accra': 'GH',
  'Africa/Johannesburg': 'ZA',
  'Europe/London': 'GB',
  'Europe/Paris': 'FR',
  'Europe/Berlin': 'DE',
  'Asia/Dubai': 'AE',
  'Asia/Riyadh': 'SA',
  'Asia/Kuwait': 'KW',
  'Asia/Kolkata': 'IN',
  'Asia/Singapore': 'SG',
  'Asia/Tokyo': 'JP',
  'Australia/Sydney': 'AU',
  'America/Toronto': 'CA',
  'America/New_York': 'US',
};
export function region(country: string) {
  if (!countryCodes.includes(country)) throw new Error('Invalid country');
  return {
    country,
    currency: euro.includes(country)
      ? ('EUR' as const)
      : (money[country] ?? 'USD'),
    delivery: 'Remote delivery is available, subject to cohort confirmation.',
    timezone:
      (
        {
          NG: 'Africa/Lagos',
          FR: 'Europe/Paris',
          SA: 'Asia/Riyadh',
          AE: 'Asia/Dubai',
          GB: 'Europe/London',
          IN: 'Asia/Kolkata',
          JP: 'Asia/Tokyo',
        } as Record<string, string>
      )[country] ?? 'Confirm your time zone during admissions',
    payment:
      'Payment instructions follow an approved admission offer or invoice. Online payment is not enabled.',
  };
}
export function countryFromTimeZone(timeZone?: string) {
  if (!timeZone) return undefined;
  return timeZoneCountries[timeZone];
}

export function suggestCountry(
  languages: readonly string[],
  timeZone?: string,
) {
  const timeZoneCountry = countryFromTimeZone(timeZone);
  if (timeZoneCountry) return timeZoneCountry;
  for (const language of languages) {
    try {
      const code = new Intl.Locale(language).region;
      // A locale such as en-SJ is not reliable evidence of the visitor's
      // country. Time zone evidence is preferred; otherwise use a real
      // country hint and keep the safe Nigeria fallback in the client.
      if (code && code !== 'SJ' && countryCodes.includes(code)) return code;
    } catch {
      /* Invalid browser preference. */
    }
  }
  return undefined;
}
export const regionalPolicy: Readonly<Record<string, number>> = {
  NG: 100,
  FR: 130,
}; // New markets require founder approval.

/**
 * Founder-approved fixed tuition overrides. It is intentionally empty until
 * an individual programme/country amount is approved; the existing regional
 * policy remains the only active non-Nigeria rule.
 */
export const regionalPriceMatrix: Readonly<
  Partial<Record<string, Readonly<Partial<Record<string, number>>>>>
> = {};

/**
 * Optional country-specific catalogue restrictions.  An omitted country is
 * intentionally treated as eligible for the published catalogue: no regional
 * exclusion has been approved yet.  When a restriction is approved it must be
 * added here and covered by the pricing and admissions tests.
 */
export const regionalAvailability: Readonly<
  Partial<Record<string, readonly string[]>>
> = {};

export function programmeAvailable(country: string, programme: Programme | string) {
  if (!countryCodes.includes(country)) return false;
  const allowed = regionalAvailability[country];
  return !allowed || allowed.includes(typeof programme === 'string' ? programme : programme.id);
}
