import { getPreferences, updateTuition } from './region-controls';
import { formatMoney, type Currency } from '../pricing';
import { submitToFormspree } from './formspree';

type Quote = {
  id: string;
  amount: number | null;
  currency: Currency | null;
  eligible: boolean;
  plans: Record<string, { week: number; amount: number }[]>;
};

for (const form of document.querySelectorAll<HTMLFormElement>(
  '[data-campaign-registration]',
)) {
  const status = form.querySelector<HTMLElement>('[data-registration-status]')!;
  const programme = form.querySelector<HTMLSelectElement>(
    '[data-registration-programme]',
  )!;
  const plan = form.querySelector<HTMLSelectElement>('[data-registration-plan]')!;
  const tuition = form.querySelector<HTMLElement>('[data-registration-tuition]')!;
  const planReview = form.querySelector<HTMLOListElement>(
    '[data-registration-plan-review]',
  )!;
  const button = form.querySelector<HTMLButtonElement>('[type=submit]')!;
  let quotes: Quote[] = [];
  let token = '';
  let widget: string | undefined;
  let busy = false;
  let formspreeMode = true;
  let id = crypto.randomUUID();
  let completedSubmission = '';

  const selectedQuote = () => quotes.find((quote) => quote.id === programme.value);

  function renderReview() {
    const quote = selectedQuote();
    const selectedOption = programme.selectedOptions[0];
    const fallback = selectedOption?.dataset.baseTuition
      ? formatMoney(Number(selectedOption.dataset.baseTuition), 'NGN')
      : tuition.dataset.defaultTuition ?? 'Tuition enquiry';
    const value =
      quote?.amount !== null && quote?.amount !== undefined && quote.currency
        ? formatMoney(quote.amount, quote.currency)
        : fallback;
    tuition.textContent = value;
    tuition.dataset.programme = programme.value;
    tuition.dataset.tuition = selectedOption?.dataset.baseTuition ?? '';
    tuition.dataset.defaultTuition = fallback;

    const previous = plan.value;
    plan.replaceChildren(
      new Option('Full payment', 'Full payment'),
      ...Object.keys(quote?.plans ?? {}).map((label) => new Option(label, label)),
      new Option('Request a custom schedule', 'Request a custom schedule'),
    );
    if ([...plan.options].some((option) => option.value === previous))
      plan.value = previous;

    const programmeLink = form.querySelector<HTMLAnchorElement>(
      '[data-registration-programme-link]',
    );
    if (programmeLink)
      programmeLink.href = '/academy/programmes/' + programme.value;

    const parts =
      plan.value === 'Full payment'
        ? quote?.amount !== null && quote?.amount !== undefined && quote.currency
          ? [{ week: 0, amount: quote.amount, currency: quote.currency }]
          : []
        : plan.value === 'Request a custom schedule'
          ? []
          : (quote?.plans[plan.value] ?? []).map((part) => ({
              ...part,
              currency: quote?.currency ?? null,
            }));
    planReview.replaceChildren(
      ...parts.map((part) => {
        const item = document.createElement('li');
        item.textContent =
          (part.week === 0 ? 'Registration' : 'Week ' + part.week) +
          ' · ' +
          (part.currency ? formatMoney(part.amount, part.currency) : fallback);
        return item;
      }),
    );
    if (plan.value === 'Request a custom schedule') {
      const item = document.createElement('li');
      item.textContent = 'The Academy team will confirm the schedule before payment.';
      planReview.append(item);
    }
    if (quote && !quote.eligible) button.disabled = true;
    else if (!busy && formspreeMode) button.disabled = false;
  }

  const selected = new URLSearchParams(location.search).get('programme');
  if (selected && [...programme.options].some((option) => option.value === selected))
    programme.value = selected;
  programme.addEventListener('change', () => {
    id = crypto.randomUUID();
    renderReview();
    void updateTuition();
  });
  plan.addEventListener('change', renderReview);
  document.addEventListener('lionsec:quotes', (event) => {
    quotes = (event as CustomEvent<{ quotes: Quote[] }>).detail.quotes;
    renderReview();
  });
  void updateTuition();
  renderReview();

  fetch('/api/config')
    .then((response) => response.json())
    .then(async (config: { admissions?: boolean; siteKey?: string | null }) => {
      if (!config.admissions || !config.siteKey) {
        status.textContent =
          'Enquiry mode is ready. No payment is due at this stage.';
        button.textContent = 'Send my enquiry';
        button.disabled = false;
        return;
      }
      formspreeMode = false;
      button.disabled = true;
      button.textContent = 'Complete registration';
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
          action: 'registration',
          callback: (value: string) => {
            token = value;
            status.textContent = 'Verification complete. You can submit your registration.';
            button.disabled = false;
          },
          'expired-callback': () => {
            token = '';
            status.textContent = 'Verification expired. Please complete it again.';
            button.disabled = true;
          },
        },
      );
    })
    .catch(() => {
      formspreeMode = true;
      button.disabled = false;
      status.textContent =
        'Enquiry mode is ready. No payment is due at this stage.';
      button.textContent = 'Send my enquiry';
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
      status.textContent = 'Sending your registration enquiry…';
    try {
      if (formspreeMode) {
        const formData = new FormData(form);
        formData.set('_subject', 'January 2027 intake registration');
        formData.set('form_type', 'January 2027 intake registration');
        formData.set('country', preferences.country);
        formData.set('currency', preferences.currency);
        formData.set('payment_plan', plan.value);
        formData.set('tuition_estimate', tuition.textContent?.trim() ?? '');
        await submitToFormspree(formData);
        completedSubmission = identity;
        status.innerHTML =
          '<strong>Thank you for your interest in LionSec Hub Academy.</strong> We have received your enquiry and will contact you with programme availability and the next steps. No payment is due at this stage.';
      } else {
        const payload = {
          ...values,
          kind: 'registration',
          country: preferences.country,
          consent: values.consent === 'on',
          campaign: form.dataset.campaignId,
          token,
        };
        const response = await fetch('/api/registrations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': id,
          },
          body: JSON.stringify(payload),
        });
        const data = (await response.json()) as {
          registrationReference?: string;
          invoiceReference?: string;
          code?: string;
        };
        if (!response.ok || !data.registrationReference)
          throw Error(data.code ?? 'registration_unavailable');
        completedSubmission = identity;
        status.innerHTML =
          '<strong>Registration received.</strong> Your reference is <strong>' +
          data.registrationReference +
          '</strong>. Payment has not been verified and course access has not been granted.' +
          (data.invoiceReference
            ? ' <a href="/academy/january-2027/payment?registration=' +
              encodeURIComponent(data.registrationReference) +
              '">Review payment instructions</a>.'
            : '');
      }
      form.querySelectorAll('fieldset').forEach((field) => (field.disabled = true));
      button.hidden = true;
    } catch (error) {
      status.textContent =
        error instanceof Error && error.message === 'spam_rejected'
          ? 'Please leave the hidden verification field empty and retry.'
          : error instanceof Error && error.message === 'registration_closed'
            ? 'January 2027 registration is closed.'
            : 'We could not send your registration. No payment is due. Please check your details and retry, or send an enquiry through the Academy contact route.';
      button.disabled = false;
    } finally {
      busy = false;
      token = '';
      if (widget) window.turnstile?.reset(widget);
      status.focus();
    }
  });
}
