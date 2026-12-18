import { formatMoney } from '../pricing';

for (const root of document.querySelectorAll<HTMLElement>('[data-campaign-payment]')) {
  const state = root.querySelector<HTMLElement>('[data-payment-state]')!;
  const details = root.querySelector<HTMLElement>('[data-payment-details]')!;
  const form = root.querySelector<HTMLFormElement>('[data-receipt-form]')!;
  const reference = new URLSearchParams(location.search).get('registration') ?? '';
  const copy = async (value: string, button: HTMLButtonElement) => {
    try {
      await navigator.clipboard.writeText(value);
      const original = button.textContent;
      button.textContent = 'Copied';
      window.setTimeout(() => (button.textContent = original), 1600);
    } catch {
      state.textContent = 'Copy is unavailable in this browser. Select the value manually.';
    }
  };
  if (!/^LSH-REG-[A-Z0-9]{8,32}$/.test(reference)) {
    state.textContent = 'A valid registration reference is required before payment instructions can be shown.';
    continue;
  }
  fetch('/api/registrations/checkout?registration=' + encodeURIComponent(reference))
    .then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw Error(data.code ?? 'checkout_unavailable');
      return data as {
        checkout: { invoiceReference: string; amount: number; currency: 'NGN' };
        bank: { bank: string; accountName: string; accountNumber: string; currency: 'NGN' };
        paymentReference: string;
      };
    })
    .then((data) => {
      state.hidden = true;
      details.hidden = false;
      const set = (selector: string, value: string) => {
        const node = root.querySelector<HTMLElement>(selector);
        if (node) node.textContent = value;
      };
      set('[data-bank-name]', data.bank.bank);
      set('[data-bank-account-name]', data.bank.accountName);
      set('[data-bank-account-number]', data.bank.accountNumber);
      set('[data-bank-currency]', data.bank.currency);
      set('[data-payment-reference]', data.paymentReference);
      set('[data-invoice-amount]', formatMoney(data.checkout.amount, data.checkout.currency));
      form.querySelector<HTMLInputElement>('[data-registration-reference]')!.value = reference;
      root.querySelector<HTMLButtonElement>('[data-copy-account]')?.addEventListener('click', (event) =>
        void copy(data.bank.accountNumber, event.currentTarget as HTMLButtonElement),
      );
      root.querySelector<HTMLButtonElement>('[data-copy-reference]')?.addEventListener('click', (event) =>
        void copy(data.paymentReference, event.currentTarget as HTMLButtonElement),
      );
    })
    .catch((error: unknown) => {
      state.textContent =
        error instanceof Error && error.message === 'invoice_awaiting_approval'
          ? 'Your registration was received. Payment instructions will appear after the invoice is approved by LionSec Hub.'
          : 'Payment instructions are not available yet. No payment is due. Please contact admissions if you need assistance.';
    });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const file = form.querySelector<HTMLInputElement>('input[type=file]')?.files?.[0];
    if (!file || file.size > 5 * 1024 * 1024) {
      state.hidden = false;
      state.textContent = 'Choose a JPEG, PNG or PDF receipt no larger than 5 MB.';
      return;
    }
    const submit = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
    submit.disabled = true;
    const body = new FormData(form);
    try {
      const response = await fetch('/api/registrations/payment-receipt', { method: 'POST', body });
      const data = await response.json();
      if (!response.ok || !data.received) throw Error(data.code ?? 'receipt_unavailable');
      state.hidden = false;
      state.textContent = 'Receipt received for protected finance review. Payment is not yet verified and course access remains unavailable. Payment submission reference: ' + data.paymentReference;
      form.hidden = true;
    } catch {
      state.hidden = false;
      state.textContent = 'The receipt could not be submitted. No access has been granted; please retry when storage is available.';
      submit.disabled = false;
    }
  });
}
