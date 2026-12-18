import { getPreferences, updateTuition } from './region-controls';
import { formatMoney, type Currency } from '../pricing';
import { t, localeFromPath } from '../i18n';
declare global {
  interface Window {
    turnstile?: {
      render: (
        element: HTMLElement,
        options: Record<string, unknown>,
      ) => string;
      reset: (id: string) => void;
    };
  }
}
const copy = t(localeFromPath(location.pathname));
type Quote = {
  id: string;
  amount: number | null;
  currency: Currency | null;
  eligible: boolean;
  plans: Record<string, { week: number; amount: number }[]>;
};
for (const form of document.querySelectorAll<HTMLFormElement>(
  '[data-application-form]',
)) {
  const status = form.querySelector<HTMLElement>('[data-form-status]')!,
    button = form.querySelector<HTMLButtonElement>('[type=submit]')!;
  const programme = form.querySelector<HTMLSelectElement>('[name=programme]'),
    plan = form.querySelector<HTMLSelectElement>('[name=plan]');
  let quotes: Quote[] = [],
    widget: string | undefined,
    token = '',
    id = crypto.randomUUID(),
    busy = false;
  if (programme) {
    const selected = new URLSearchParams(location.search).get('programme');
    if (selected && [...programme.options].some((o) => o.value === selected))
      programme.value = selected;
    programme.addEventListener('change', () => {
      id = crypto.randomUUID();
      review();
    });
  }
  function review() {
    if (!programme || !plan) return;
    const q = quotes.find((q) => q.id === programme.value);
    const previous = plan.value;
    plan.replaceChildren(
      new Option(copy.full, 'Full payment'),
      ...Object.keys(q?.plans ?? {}).map((label) => new Option(label, label)),
      new Option(copy.custom, 'Request a custom schedule'),
    );
    if ([...plan.options].some((o) => o.value === previous))
      plan.value = previous;
    const link = form.querySelector<HTMLAnchorElement>('[data-programme-link]');
    if (link) link.href = '/academy/programmes/' + programme.value;
    const fallbackTuition = programme.selectedOptions[0]?.dataset.baseTuition
      ? formatMoney(Number(programme.selectedOptions[0].dataset.baseTuition), 'NGN')
      : form.querySelector<HTMLElement>('[data-selected-tuition]')?.dataset
          .defaultTuition ?? copy.fxUnavailable;
    form.querySelector('[data-selected-tuition]')!.textContent = fallbackTuition;
    const availability = form.querySelector<HTMLElement>('[data-application-availability]');
    if (availability) {
      availability.textContent = q?.eligible
        ? 'This programme is configured for your selected country; cohort capacity is confirmed during admissions.'
        : 'This programme is not currently available in your selected country.';
    }
    const list = form.querySelector('[data-plan-review]')!;
    list.replaceChildren(
      ...(q?.plans[plan.value] ?? []).map((part) => {
        const li = document.createElement('li');
        li.textContent =
          (part.week === 0 ? 'Registration' : 'Week ' + part.week) +
          ' · ' +
          formatMoney(part.amount, 'NGN');
        return li;
      }),
    );
    const state = programme.selectedOptions[0].dataset.status;
    button.textContent =
      state === 'available'
        ? copy.submit
        : state === 'upcoming'
          ? copy.interest
          : copy.researchEnquiry;
    if (q && !q.eligible) button.disabled = true;
  }
  plan?.addEventListener('change', review);
  document.addEventListener('lionsec:quotes', (event) => {
    quotes = (event as CustomEvent<{ quotes: Quote[] }>).detail.quotes;
    review();
  });
  void updateTuition();
  review();
  fetch('/api/config')
    .then((r) => r.json())
    .then(async (config) => {
      if (!config.admissions || !config.siteKey) return;
      if (!window.turnstile)
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement('script');
          script.src =
            'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
          script.async = true;
          script.onload = () => resolve();
          script.onerror = () => reject();
          document.head.append(script);
        });
      widget = window.turnstile?.render(
        form.querySelector<HTMLElement>('[data-turnstile]')!,
        {
          sitekey: config.siteKey,
          action: form.dataset.kind,
          callback: (value: string) => {
            token = value;
            button.disabled = false;
          },
          'expired-callback': () => {
            token = '';
            button.disabled = true;
          },
        },
      );
      status.textContent = copy.challenge;
    })
    .catch(() => {
      status.textContent = copy.unavailable;
    });
  let previousSubmission = '';
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy || !form.reportValidity() || !token) return;
    busy = true;
    button.disabled = true;
    const values = Object.fromEntries(new FormData(form));
    const payload = {
      ...values,
      kind: form.dataset.kind,
      language: form.dataset.language,
      country: getPreferences().country,
      consent: values.consent === 'on',
      token,
    };
    const identity = JSON.stringify({ ...payload, token: undefined });
    if (previousSubmission && previousSubmission !== identity)
      id = crypto.randomUUID();
    previousSubmission = identity;
    try {
      const response = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': id },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok || data.stored !== true) {
        status.textContent =
          response.status === 429
            ? copy.rateLimited
            : response.status === 503
              ? copy.unavailable
              : copy.error;
        throw Error('not confirmed');
      }
      status.textContent =
        (data.email === 'sent' ? copy.sent : copy.pending) +
        ' ' +
        data.reference;
      form
        .querySelectorAll('fieldset')
        .forEach((field) => (field.disabled = true));
      button.hidden = true;
    } catch {
      if (!status.textContent || status.textContent === copy.challenge)
        status.textContent = copy.error;
    } finally {
      busy = false;
      token = '';
      if (widget) window.turnstile?.reset(widget);
      status.focus();
    }
  });
}
