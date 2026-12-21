import { programmes } from '../../data/academy.js';
import { detailsFor } from '../../data/academy-details.js';
import type { Submission, CampaignRegistration } from './validation.js';

type AcademyReplyData = Submission | CampaignRegistration;

export interface AcademyReplyOptions {
  origin?: string;
  replyTo?: string;
}

const DEFAULT_ORIGIN = 'https://lionsechub.com';
const DEFAULT_REPLY_TO = 'lionsechub@gmail.com';
const DEFAULT_WHATSAPP = '+234 810 754 9232';

const copy = {
  en: {
    hello: 'Hello', application: 'Application received', registration: 'January 2027 registration received',
    interest: 'Interest recorded', research_enquiry: 'Research enquiry received',
    thanks: 'Thank you for choosing LionSec Hub Academy.',
    next: 'Our Academy team will email you about availability, dates and next steps. You can reply to this email with any questions.',
    note: 'No payment is due from this email. Your place and payment have not been confirmed.',
    preview: 'Curriculum preview', link: 'View programme details', weeks: 'weeks', ref: 'Reference',
    invoice: 'Invoice reference', practice: 'Practical exercise',
  },
  fr: {
    hello: 'Bonjour', application: 'Candidature reÃ§ue', registration: 'Demande dâ€™inscription reÃ§ue pour janvier 2027',
    interest: 'Demande reÃ§ue', research_enquiry: 'Demande de recherche reÃ§ue',
    thanks: 'Merci de votre intÃ©rÃªt pour LionSec Hub Academy.',
    next: 'Notre Ã©quipe vous Ã©crira pour prÃ©ciser les disponibilitÃ©s, les dates et les prochaines Ã©tapes. Vous pouvez rÃ©pondre Ã  ce message.',
    note: 'Aucun paiement nâ€™est demandÃ© dans ce message. Il ne confirme ni votre place ni votre paiement.',
    preview: 'AperÃ§u du programme en anglais', link: 'Consulter le programme', weeks: 'semaines', ref: 'RÃ©fÃ©rence',
    invoice: 'RÃ©fÃ©rence de facture', practice: 'Exercice pratique',
  },
  ar: {
    hello: 'Ù…Ø±Ø­Ø¨Ø§Ù‹', application: 'ØªÙ„Ù‚ÙŠÙ†Ø§ Ø·Ù„Ø¨Ùƒ', registration: 'ØªÙ„Ù‚ÙŠÙ†Ø§ Ø·Ù„Ø¨ ØªØ³Ø¬ÙŠÙ„Ùƒ Ù„Ø¯ÙˆØ±Ø© ÙŠÙ†Ø§ÙŠØ± 2027',
    interest: 'ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø§Ù‡ØªÙ…Ø§Ù…Ùƒ', research_enquiry: 'ØªÙ„Ù‚ÙŠÙ†Ø§ Ø§Ø³ØªÙØ³Ø§Ø±Ùƒ Ø§Ù„Ø¨Ø­Ø«ÙŠ',
    thanks: 'Ø´ÙƒØ±Ø§Ù‹ Ù„Ø§Ø®ØªÙŠØ§Ø±Ùƒ Ø£ÙƒØ§Ø¯ÙŠÙ…ÙŠØ© LionSec Hub.',
    next: 'Ø³ÙŠØ±Ø§Ø³Ù„Ùƒ ÙØ±ÙŠÙ‚ Ø§Ù„Ø£ÙƒØ§Ø¯ÙŠÙ…ÙŠØ© Ø¨Ø´Ø£Ù† Ø§Ù„ØªÙˆØ§ÙØ± ÙˆØ§Ù„Ù…ÙˆØ§Ø¹ÙŠØ¯ ÙˆØ§Ù„Ø®Ø·ÙˆØ§Øª Ø§Ù„ØªØ§Ù„ÙŠØ©. ÙŠÙ…ÙƒÙ†Ùƒ Ø§Ù„Ø±Ø¯ Ø¹Ù„Ù‰ Ù‡Ø°Ù‡ Ø§Ù„Ø±Ø³Ø§Ù„Ø© Ù„Ø·Ø±Ø­ Ø£ÙŠ Ø³Ø¤Ø§Ù„.',
    note: 'Ù„Ø§ ÙŠÙ„Ø²Ù… Ø§Ù„Ø¯ÙØ¹ Ø¹Ø¨Ø± Ù‡Ø°Ù‡ Ø§Ù„Ø±Ø³Ø§Ù„Ø©ØŒ ÙˆÙ‡ÙŠ Ù„Ø§ ØªØ¤ÙƒØ¯ Ø­Ø¬Ø² Ù…Ù‚Ø¹Ø¯ Ø£Ùˆ Ø§Ø³ØªÙ„Ø§Ù… Ø¯ÙØ¹Ø©.',
    preview: 'Ù„Ù…Ø­Ø© Ø¹Ù† Ø§Ù„Ù…Ù†Ù‡Ø¬ Ø¨Ø§Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠØ©', link: 'Ø¹Ø±Ø¶ ØªÙØ§ØµÙŠÙ„ Ø§Ù„Ø¨Ø±Ù†Ø§Ù…Ø¬', weeks: 'Ø£Ø³Ø¨ÙˆØ¹Ø§Ù‹', ref: 'Ø§Ù„Ø±Ù‚Ù… Ø§Ù„Ù…Ø±Ø¬Ø¹ÙŠ',
    invoice: 'Ù…Ø±Ø¬Ø¹ Ø§Ù„ÙØ§ØªÙˆØ±Ø©', practice: 'ØªØ¯Ø±ÙŠØ¨ Ø¹Ù…Ù„ÙŠ',
  },
} as const;

function escape(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function safeOrigin(value?: string) {
  try {
    const url = new URL(value || DEFAULT_ORIGIN);
    return url.protocol === 'https:' ? url.origin : DEFAULT_ORIGIN;
  } catch {
    return DEFAULT_ORIGIN;
  }
}

export function academyReply(
  data: AcademyReplyData,
  reference: string,
  invoice?: string,
  options: AcademyReplyOptions = {},
) {
  const course = programmes.find((programme) => programme.id === data.programme);
  if (!course) throw new Error('Unknown Academy programme');
  const language = data.language ?? 'en';
  const t = copy[language];
  const purpose = 'purpose' in data ? data.purpose : undefined;
  const title = data.kind === 'registration' ? t.registration : t[purpose ?? 'application'];
  const modules = detailsFor(course).modules.slice(0, 3);
  const origin = safeOrigin(options.origin);
  const programmeUrl = origin + '/academy/programmes/' + encodeURIComponent(course.id);
  const replyTo = options.replyTo || DEFAULT_REPLY_TO;
  const greeting = t.hello + ' ' + data.name.trim().split(/\s+/)[0] + ',';
  const references = [t.ref + ' Â· ' + reference, ...(invoice ? [t.invoice + ' Â· ' + invoice] : [])];
  const practicalExercise = modules[0]?.laboratory;
  const text = [
    'LionSec Hub Academy', title, greeting, t.thanks, t.next, ...references,
    course.title + ' Â· ' + course.weeks + ' ' + t.weeks, t.preview,
    ...modules.map((module, index) => `${index + 1}. ${module.title} â€” ${module.focus}`),
    ...(practicalExercise ? [t.practice, practicalExercise] : []),
    t.link + ': ' + programmeUrl, t.note, replyTo, 'WhatsApp ' + DEFAULT_WHATSAPP,
  ].join('\n\n');
  const htmlTitle = escape(title);
  const html = `<!doctype html>
<html lang="${language}" dir="${language === 'ar' ? 'rtl' : 'ltr'}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${htmlTitle}</title></head>
<body style="margin:0;background:#edf1f5;color:#12263e;font:16px/1.5 Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="padding:18px 8px">
<table role="presentation" align="center" width="100%" cellpadding="0" cellspacing="0" style="max-width:596px;background:#fff;border-top:5px solid #ebb947">
<tr><td style="background:#081d35;color:#fff;padding:24px">
<table role="presentation" cellspacing="0" cellpadding="0"><tr>
<td><img src="${origin}/assets/logo.png" width="54" height="54" alt="LionSec Hub logo" style="display:block;background:#fff;border-radius:8px"></td>
<td style="padding:0 14px;font-size:20px;font-weight:bold">LionSec Hub<br><span style="color:#f6ca65;font-size:11px;letter-spacing:3px">ACADEMY</span></td>
</tr></table>
<h1 style="margin:22px 0 6px;font-size:28px;line-height:1.2">${htmlTitle}</h1>
<div style="color:#c4d6e6;font-size:13px;overflow-wrap:anywhere">${references.map(escape).join('<br>')}</div></td></tr>
<tr><td style="padding:22px 24px 8px">
<strong>${escape(greeting)}</strong>
<p style="margin:6px 0 18px">${escape(t.thanks)} ${escape(t.next)}</p>
<div style="background:#eff4f8;padding:18px;border-bottom:3px solid #ebb947">
<strong style="font-size:13px;color:#365571">${escape(t.preview)} &nbsp; / &nbsp; ${escape(String(course.weeks))} ${escape(t.weeks)}</strong>
<h2 dir="ltr" style="margin:6px 0 10px;font-size:21px;line-height:1.25">${escape(course.title)}</h2>
<table dir="ltr" lang="en" role="presentation" cellpadding="0" cellspacing="0" width="100%">
${modules.map((module, index) => `<tr><td valign="top" width="34" style="padding:8px 0;color:#926109;font-weight:bold">0${index + 1}</td><td style="padding:8px 0;font-size:15px;line-height:1.4"><strong>${escape(module.title)}</strong><br>${escape(module.focus)}</td></tr>`).join('')}
</table></div>
${practicalExercise ? `<p style="font-size:15px"><strong>${escape(t.practice)}</strong><br><span lang="en" dir="ltr">${escape(practicalExercise)}</span></p>` : ''}
<a href="${escape(programmeUrl)}" style="display:inline-block;background:#f5c65a;color:#081d35;font-size:15px;font-weight:bold;text-decoration:none;padding:12px 18px;border-radius:5px">${escape(t.link)}</a>
<p style="font-size:13px;color:#49617a">${escape(t.note)}</p></td></tr>
<tr><td dir="ltr" style="background:#081d35;padding:18px 24px;font-size:14px;color:#fff"><strong>LionSec Hub Academy</strong><br><a style="color:#f6ca65" href="mailto:${escape(replyTo)}">${escape(replyTo)}</a> &nbsp;<a style="color:#fff" href="https://wa.me/2348107549232">WhatsApp ${escape(DEFAULT_WHATSAPP)}</a></td></tr>
</table></td></tr></table></body></html>`;
  return { subject: title + ' Â· ' + course.title, html, text, reply_to: replyTo };
}

