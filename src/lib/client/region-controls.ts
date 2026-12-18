import {
  countryCodes,
  region,
  suggestCountry,
} from '../../data/regions';
import { formatMoney, type Currency } from '../pricing';
import { localeFromPath, t } from '../i18n';

const copy = t(localeFromPath(location.pathname));
const key = 'lionsec-global-preferences';
type Preferences = { country: string; currency: Currency; manual: boolean };
const browserTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const localSuggestion =
  suggestCountry(navigator.languages, browserTimeZone) ?? 'NG';

let preferences: Preferences = {
  country: localSuggestion,
  currency: region(localSuggestion).currency,
  manual: false,
};

let savedManual = false;
try {
  const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as
    | { country?: string; manual?: boolean }
    | null;
  savedManual = Boolean(
    saved?.manual && saved.country && countryCodes.includes(saved.country),
  );
  if (savedManual && saved?.country) {
    preferences = {
      country: saved.country,
      currency: region(saved.country).currency,
      manual: saved.manual === true,
    };
  } else {
    preferences.currency = region(preferences.country).currency;
  }
} catch {
  preferences.currency = region(preferences.country).currency;
}

const names = new Intl.DisplayNames(document.documentElement.lang || 'en', {
  type: 'region',
});
const controls = [...document.querySelectorAll<HTMLElement>('[data-region-controls]')];

function flag(code: string) {
  return code
    .toUpperCase()
    .replace(/./g, (letter) => String.fromCodePoint(127397 + letter.charCodeAt(0)));
}

function fill(select: HTMLSelectElement) {
  if (select.options.length > 1) return;
  select.replaceChildren(
    ...countryCodes
      .map((code) => new Option(flag(code) + ' ' + (names.of(code) ?? code), code))
      .sort((a, b) => a.text.localeCompare(b.text)),
  );
  select.value = preferences.country;
}

export function getPreferences() {
  return { ...preferences };
}

let generation = 0;
export async function updateTuition() {
  const current = ++generation;
  const targets = [...document.querySelectorAll<HTMLElement>('[data-tuition]')];
  if (!targets.length && !document.querySelector('[data-application-form]')) return;
  try {
    const response = await fetch(
      '/api/tuition?country=' + encodeURIComponent(preferences.country),
    );
    if (!response.ok) throw Error('unavailable');
    const data = (await response.json()) as {
      quotes: {
        id: string;
        amount: number | null;
        currency: Currency | null;
        eligible: boolean;
        rateTimestamp: number | null;
        plans: Record<string, { week: number; amount: number }[]>;
      }[];
    };
    if (current !== generation) return;
    for (const target of targets) {
      const q = data.quotes.find((quote) => quote.id === target.dataset.programme);
      const fallback =
        target.dataset.defaultTuition ??
        (target.dataset.tuition
          ? formatMoney(Number(target.dataset.tuition), 'NGN')
          : target.textContent ?? copy.fxUnavailable);
      const value =
        q?.amount !== null && q?.amount !== undefined && q.currency
          ? formatMoney(q.amount, q.currency)
          : fallback;
      if (target.textContent !== value) target.textContent = value;
      const availability = document.querySelector<HTMLElement>(
        `[data-availability="${target.dataset.programme}"]`,
      );
      if (availability) {
        availability.textContent = q?.eligible
          ? 'Available in your selected country, subject to confirmed cohort capacity.'
          : 'This programme is not currently available in your selected country.';
      }
    }
    for (const table of document.querySelectorAll<HTMLElement>('[data-plan]')) {
      table
        .querySelectorAll<HTMLElement>('[data-installment]')
        .forEach((cell) => {
          const q = data.quotes.find(
            (quote) => quote.id === table.dataset.programme,
          );
          const scheduled = q?.plans[table.dataset.schedule ?? '']?.find(
            (part) => String(part.week) === cell.dataset.week,
          );
          const fallback =
            cell.dataset.defaultTuition ??
            (cell.dataset.installment
              ? formatMoney(Number(cell.dataset.installment), 'NGN')
              : cell.textContent ?? copy.fxUnavailable);
          cell.textContent =
            scheduled && q?.currency
              ? formatMoney(scheduled.amount, q.currency)
              : fallback;
        });
    }
    document.dispatchEvent(new CustomEvent('lionsec:quotes', { detail: data }));
  } catch {
    if (current !== generation) return;
    targets.forEach((target) => {
      target.textContent =
        target.dataset.defaultTuition ??
        (target.dataset.tuition
          ? formatMoney(Number(target.dataset.tuition), 'NGN')
          : copy.fxUnavailable);
    });
    document.querySelectorAll<HTMLElement>('[data-installment]').forEach((node) => {
      node.textContent =
        node.dataset.defaultTuition ??
        formatMoney(Number(node.dataset.installment ?? 0), 'NGN');
    });
    document.dispatchEvent(new CustomEvent('lionsec:quotes', { detail: { quotes: [] } }));
  }
}

function sync() {
  const info = region(preferences.country);
  for (const control of controls) {
    const country = control.querySelector<HTMLSelectElement>('[data-country]');
    const currency = control.querySelector<HTMLElement>('[data-currency]');
    if (!country) continue;
    if (country.options.length === 1)
      country.replaceChildren(
        new Option(names.of(preferences.country) ?? preferences.country, preferences.country),
      );
    country.value = preferences.country;
    if (currency) {
      currency.textContent = preferences.currency;
      currency.setAttribute('aria-label', 'Currency follows the selected country');
    }
    control.querySelectorAll('[data-delivery-info]').forEach(
      (node) => (node.textContent = info.delivery + ' ' + info.timezone + '. ' + info.payment),
    );
  }
  document.querySelectorAll('[data-country-label]').forEach(
    (node) => (node.textContent = names.of(preferences.country) ?? preferences.country),
  );
  document.dispatchEvent(new CustomEvent('lionsec:region', { detail: getPreferences() }));
  void updateTuition();
}

async function detectAutomatically() {
  if (savedManual || preferences.manual) return;
  let detected = localSuggestion;
  try {
    const response = await fetch('/api/region');
    if (response.ok) {
      const data = (await response.json()) as { country?: string };
      if (data.country && countryCodes.includes(data.country)) detected = data.country;
    }
  } catch {
    /* Browser locale and time-zone hints remain the local fallback. */
  }
  if (preferences.manual || detected === preferences.country) return;
  preferences = {
    country: detected,
    currency: region(detected).currency,
    manual: false,
  };
  sync();
}

for (const control of controls) {
  const country = control.querySelector<HTMLSelectElement>('[data-country]');
  const search = control.querySelector<HTMLInputElement>('[data-country-search]');
  if (!country) continue;
  country.addEventListener('focus', () => fill(country));
  country.addEventListener('pointerdown', () => fill(country));
  search?.addEventListener('focus', () => fill(country));
  search?.addEventListener('input', () => {
    fill(country);
    const term = search.value.trim().toLocaleLowerCase();
    for (const option of [...country.options])
      option.hidden = Boolean(term && !option.text.toLocaleLowerCase().includes(term));
  });
  country.addEventListener('change', () => {
    if (!countryCodes.includes(country.value)) return;
    preferences = {
      country: country.value,
      currency: region(country.value).currency,
      manual: true,
    };
    save();
  });
}

for (const reset of document.querySelectorAll<HTMLButtonElement>(
  '[data-reset-region]',
)) {
  reset.addEventListener('click', () => {
    try {
      localStorage.removeItem(key);
    } catch {
      /* Storage optional. */
    }
    savedManual = false;
    preferences = {
      country: localSuggestion,
      currency: region(localSuggestion).currency,
      manual: false,
    };
    sync();
    void detectAutomatically();
  });
}

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(preferences));
  } catch {
    /* Persistence may be blocked. */
  }
  sync();
}

sync();
void detectAutomatically();
window.addEventListener('pageshow', (event) => {
  if (event.persisted) sync();
});
