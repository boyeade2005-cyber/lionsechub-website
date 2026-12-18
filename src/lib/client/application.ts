import { getPreferences, updateTuition } from './region-controls';
import { formatMoney, type Currency } from '../pricing';
import { t, localeFromPath } from '../i18n';
import { submitToFormspree } from './formspree';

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
  const status = form.querySelector<HTMLElement>('[data-form-status]')!;
  const button = form.querySelector<HTMLButtonElement>('[type=submit]')!;
  const programme = form.querySelector<HTMLSelectElement>('[name=programme]');
  const plan = form.querySelector<HTMLSelectElement>('[name=plan]');
  let quotes: Quote[] = [];
  let widget: string | undefined;
  let token = '';
  let id = crypto.randomUUID();
  let busy = false;
  let formspreeMode = true;
  let completedSubmission = '';

  button.disabled = false;
  status.textContent =
    'Complete the form to send a secure enquiry. No payment is collected here.';

  if (programme) {
    const selected = new URLSearchParams(location.search).get('programme');
    if (selected && [...programme.options].some((option) => option.value === selected))
      programme.value = selected;
    programme.addEventListener('change', () => {
      id = crypto.randomUUID();
      review();
    });
  }

  function review() {
    if (!programme || !plan) return;
    const quote = quotes.find((item) => item.id === programme.value);
    const previous = plan.value;
    plan.replaceChildren(
      new Option(copy.full, 'Full payment'),
      ...Object.keys(quote?.plans ?? {}).map((label) => new Option(label, label)),
      new Option(copy.custom, 'Request a custom schedule'),
    );
    if ([...plan.options].some((option) => option.value === previous))
      plan.value = previous;
    const link = form.querySelector<HTMLAnchorElement>('[data-programme-link]');
    if (link) link.href = '/academy/programmes/' + programme.value;
    const fallbackTuition = programme.selectedOptions[0]?.dataset.baseTuition
      ? formatMoney(Number(programme.selectedOptions[0].dataset.baseTuition), 'NGN')
      : form.querySelector<HTMLElement>('[data-selected-tuition]')?.dataset
          .defaultTuition ?? copy.fxUnavailable;
    const tuition = form.querySelector<HTMLElement>('[data-selected-tuition]');
    if (tuition) tuition.textContent = fallbackTuition;
    const availability = form.querySelector<HTMLElement>('[data-application-availability]');
    if (availability) {
      availability.textContent = quote?.eligible
        ? 'This programme is configured for your selected country; cohort capacity is confirmed during admissions.'
        : 'This programme is not currently available in your selected country.';
    }
    const list = form.querySelector('[data-plan-review]');
    if (list)
      list.replaceChildren(
        ...(quote?.plans[plan.value] ?? []).map((part) => {
          const item = document.createElement('li');
          item.textContent =
            (part.week === 0 ? 'Registration' : 'Week ' + part.week) +
            ' · ' +
            formatMoney(part.amount, 'NGN');
          return item;
        }),
      );
    const state = programme.selectedOptions[0]?.dataset.status;
    button.textContent =
      state === 'available'
        ? copy.submit
        : state === 'upcoming'
          ? copy.interest
          : copy.researchEnquiry;
    if (quote && !quote.eligible) button.disabled = true;
    else if (!busy && formspreeMode) button.disabled = false;
  }

  plan?.addEventListener('change', review);
  document.addEventListener('lionsec:quotes', (event) => {
    quotes = (event as CustomEvent<{ quotes: Quote[] }>).detail.quotes;
    review();
  });
  void updateTuition();
  review();

  fetch('/api/config')
    .then((response) => response.json())
    .then(async (config: { admissions?: boolean; siteKey?: string | null }) => {
      if (!config.admissions || !config.siteKey) {
        status.textContent =
          'Secure enquiry submission is ready. No payment is collected here.';
        button.disabled = false;
        return;
      }
      formspreeMode = false;
      button.disabled = true;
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
      formspreeMode = true;
      button.disabled = false;
      status.textContent =
        'Secure enquiry submission is ready. No payment is collected here.';
    });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy || !form.reportValidity() || (!formspreeMode && !token)) return;
    const values = Object.fromEntries(new FormData(form));
    const preferences = getPreferences();
    const identity = JSON.stringify({ ...values, country: preferences.country });
    if (identity === completedSubmission) return;
    busy = true;
    button.disabled = true;
    if (formspreeMode)
      status.textContent = 'Sending your enquiry…';
    try {
      if (formspreeMode) {
        const formData = new FormData(form);
        const kind = form.dataset.kind ?? 'admission';
        formData.set('_subject', kind === 'admission' ? 'Academy registration enquiry' : `${kind} enquiry`);
        formData.set('form_type', kind === 'admission' ? 'Academy registration' : `${kind} enquiry`);
        formData.set('country', preferences.country);
        formData.set('currency', preferences.currency);
        formData.set(
          'tuition_estimate',
          form.querySelector<HTMLElement>('[data-selected-tuition]')?.textContent?.trim() ?? '',
        );
        await submitToFormspree(formData);
        completedSubmission = identity;
        status.textContent =
          kind === 'admission'
            ? 'Your Academy enquiry was sent successfully. Admission and payment instructions will follow by email if applicable.'
            : 'Your enquiry was sent successfully. LionSec Hub will respond by email.';
      } else {
        const payload = {
          ...values,
          kind: form.dataset.kind,
          language: form.dataset.language,
          country: preferences.country,
          consent: values.consent === 'on',
          token,
        };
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
          throw Error('not_confirmed');
        }
        completedSubmission = identity;
        status.textContent =
          (data.email === 'sent' ? copy.sent : copy.pending) + ' ' + data.reference;
      }
      form.querySelectorAll('fieldset').forEach((field) => (field.disabled = true));
      button.hidden = true;
    } catch (error) {
      if (error instanceof Error && error.message === 'spam_rejected')
        status.textContent = 'Please leave the hidden verification field empty and retry.';
      else if (formspreeMode)
        status.textContent =
          'The enquiry could not be sent. Please retry or use the direct email option below.';
      else if (!status.textContent || status.textContent === copy.challenge)
        status.textContent = copy.error;
      button.disabled = false;
    } finally {
      busy = false;
      token = '';
      if (widget) window.turnstile?.reset(widget);
      status.focus();
    }
  });
}
