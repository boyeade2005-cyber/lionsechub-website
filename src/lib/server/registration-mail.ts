import { academyReply } from './academy-reply.js';
import type { CampaignRegistration } from './validation.js';
import type { Environment } from './providers.js';

async function send(
  to: string[],
  subject: string,
  text: string,
  env: Environment,
  request: typeof fetch,
  key: string,
  preview?: { html: string; reply_to: string },
) {
  if (!env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL || !to.length) return false;
  const response = await request('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + env.RESEND_API_KEY,
      'Content-Type': 'application/json',
      'Idempotency-Key': key,
    },
    body: JSON.stringify({
      from: env.RESEND_FROM_EMAIL,
      to,
      subject,
      text,
      ...(preview ? { html: preview.html, reply_to: preview.reply_to } : {}),
    }),
    signal: AbortSignal.timeout(8000),
  });
  return response.ok;
}

export async function sendRegistrationEmails(
  registration: CampaignRegistration,
  registrationReference: string,
  invoiceReference: string,
  env: Environment,
  request: typeof fetch = fetch,
) {
  const reply = academyReply(registration, registrationReference, invoiceReference, {
    origin: env.PUBLIC_SITE_URL ?? env.APP_ORIGIN,
    replyTo: env.RESEND_REPLY_TO_EMAIL,
  });
  const student = await send(
    [registration.email],
    reply.subject,
    reply.text,
    env,
    request,
    'academy-student-' + registrationReference,
    reply,
  );
  const recipients = (env.REGISTRATION_ADMIN_EMAIL ?? env.FINANCE_NOTIFICATION_EMAIL ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  const admin = await send(
    recipients,
    'LionSec registration requires review Â· ' + registrationReference,
    [
      'A January 2027 registration was received.',
      'Registration reference: ' + registrationReference,
      'Invoice reference: ' + invoiceReference,
      'Review through the protected LionSec Command Finance & Enrolment module.',
      env.APP_ORIGIN
        ? env.APP_ORIGIN + '/command/finance/registrations/' + registrationReference
        : 'Protected Command link unavailable until APP_ORIGIN is configured.',
      '',
      'No receipt attachment is included in this notification.',
    ].join('\n'),
    env,
    request,
    'academy-admin-' + registrationReference,
  );
  return { student, admin };
}

export async function sendReceiptReviewNotification(
  registrationReference: string,
  paymentReference: string,
  env: Environment,
  request: typeof fetch = fetch,
) {
  const recipients = (env.FINANCE_NOTIFICATION_EMAIL ?? env.REGISTRATION_ADMIN_EMAIL ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  return send(
    recipients,
    'LionSec payment submission requires review Â· ' + paymentReference,
    [
      'A payment submission is ready for protected review.',
      'Registration reference: ' + registrationReference,
      'Payment submission reference: ' + paymentReference,
      env.APP_ORIGIN
        ? env.APP_ORIGIN + '/command/finance/payments/' + paymentReference
        : 'Protected Command link unavailable until APP_ORIGIN is configured.',
      '',
      'The receipt is stored privately and is not attached to this email.',
    ].join('\n'),
    env,
    request,
    'receipt-review-' + paymentReference,
  );
}

