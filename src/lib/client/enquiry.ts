import { submitToFormspree } from './formspree';

for (const form of document.querySelectorAll<HTMLFormElement>(
  '[data-formspree-enquiry]',
)) {
  const button = form.querySelector<HTMLButtonElement>('[type="submit"]');
  const status = form.querySelector<HTMLElement>('[data-enquiry-status]');
  if (!button || !status) continue;

  const engagement = form.querySelector<HTMLSelectElement>('[name="engagement"]');
  if (
    engagement &&
    new URLSearchParams(location.search).get('engagement') === 'corporate-training'
  )
    engagement.value = 'Corporate training';

  let busy = false;
  let completedSubmission = '';
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy || !form.reportValidity()) return;
    const formData = new FormData(form);
    const identity = JSON.stringify(
      [...formData.entries()].filter(([key]) => key !== '_gotcha'),
    );
    if (identity === completedSubmission) return;
    busy = true;
    button.disabled = true;
    status.textContent = 'Sending your enquiry…';
    formData.set('_subject', form.dataset.subject ?? 'LionSec Hub enquiry');
    formData.set('form_type', form.dataset.subject ?? 'General enquiry');
    try {
      await submitToFormspree(formData);
      completedSubmission = identity;
      status.textContent =
        'Your enquiry was sent successfully. LionSec Hub will respond by email.';
      form.querySelectorAll('input, select, textarea').forEach((field) => {
        if (field !== form.querySelector('[name="_gotcha"]'))
          (field as HTMLInputElement).disabled = true;
      });
      button.hidden = true;
    } catch (error) {
      status.textContent =
        error instanceof Error && error.message === 'spam_rejected'
          ? 'Please leave the hidden verification field empty and retry.'
          : 'The enquiry could not be sent. Please retry or use the direct email option below.';
      button.disabled = false;
    } finally {
      busy = false;
      status.focus();
    }
  });
}
