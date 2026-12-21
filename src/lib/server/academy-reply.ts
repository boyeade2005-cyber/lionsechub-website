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
    hello: 'Bonjour', application: 'Candidature re\u00c3\u00a7ue', registration: 'Demande d\u00e2\u20ac\u2122inscription re\u00c3\u00a7ue pour janvier 2027',
    interest: 'Demande re\u00c3\u00a7ue', research_enquiry: 'Demande de recherche re\u00c3\u00a7ue',
    thanks: 'Merci de votre int\u00c3\u00a9r\u00c3\u00aat pour LionSec Hub Academy.',
    next: 'Notre \u00c3\u00a9quipe vous \u00c3\u00a9crira pour pr\u00c3\u00a9ciser les disponibilit\u00c3\u00a9s, les dates et les prochaines \u00c3\u00a9tapes. Vous pouvez r\u00c3\u00a9pondre \u00c3\u00a0 ce message.',
    note: 'Aucun paiement n\u00e2\u20ac\u2122est demand\u00c3\u00a9 dans ce message. Il ne confirme ni votre place ni votre paiement.',
    preview: 'Aper\u00c3\u00a7u du programme en anglais', link: 'Consulter le programme', weeks: 'semaines', ref: 'R\u00c3\u00a9f\u00c3\u00a9rence',
    invoice: 'R\u00c3\u00a9f\u00c3\u00a9rence de facture', practice: 'Exercice pratique',
  },
  ar: {
    hello: '\u00d9\u2026\u00d8\u00b1\u00d8\u00ad\u00d8\u00a8\u00d8\u00a7\u00d9\u2039', application: '\u00d8\u00aa\u00d9\u201e\u00d9\u201a\u00d9\u0160\u00d9\u2020\u00d8\u00a7 \u00d8\u00b7\u00d9\u201e\u00d8\u00a8\u00d9\u0192', registration: '\u00d8\u00aa\u00d9\u201e\u00d9\u201a\u00d9\u0160\u00d9\u2020\u00d8\u00a7 \u00d8\u00b7\u00d9\u201e\u00d8\u00a8 \u00d8\u00aa\u00d8\u00b3\u00d8\u00ac\u00d9\u0160\u00d9\u201e\u00d9\u0192 \u00d9\u201e\u00d8\u00af\u00d9\u02c6\u00d8\u00b1\u00d8\u00a9 \u00d9\u0160\u00d9\u2020\u00d8\u00a7\u00d9\u0160\u00d8\u00b1 2027',
    interest: '\u00d8\u00aa\u00d9\u2026 \u00d8\u00aa\u00d8\u00b3\u00d8\u00ac\u00d9\u0160\u00d9\u201e \u00d8\u00a7\u00d9\u2021\u00d8\u00aa\u00d9\u2026\u00d8\u00a7\u00d9\u2026\u00d9\u0192', research_enquiry: '\u00d8\u00aa\u00d9\u201e\u00d9\u201a\u00d9\u0160\u00d9\u2020\u00d8\u00a7 \u00d8\u00a7\u00d8\u00b3\u00d8\u00aa\u00d9\u0081\u00d8\u00b3\u00d8\u00a7\u00d8\u00b1\u00d9\u0192 \u00d8\u00a7\u00d9\u201e\u00d8\u00a8\u00d8\u00ad\u00d8\u00ab\u00d9\u0160',
    thanks: '\u00d8\u00b4\u00d9\u0192\u00d8\u00b1\u00d8\u00a7\u00d9\u2039 \u00d9\u201e\u00d8\u00a7\u00d8\u00ae\u00d8\u00aa\u00d9\u0160\u00d8\u00a7\u00d8\u00b1\u00d9\u0192 \u00d8\u00a3\u00d9\u0192\u00d8\u00a7\u00d8\u00af\u00d9\u0160\u00d9\u2026\u00d9\u0160\u00d8\u00a9 LionSec Hub.',
    next: '\u00d8\u00b3\u00d9\u0160\u00d8\u00b1\u00d8\u00a7\u00d8\u00b3\u00d9\u201e\u00d9\u0192 \u00d9\u0081\u00d8\u00b1\u00d9\u0160\u00d9\u201a \u00d8\u00a7\u00d9\u201e\u00d8\u00a3\u00d9\u0192\u00d8\u00a7\u00d8\u00af\u00d9\u0160\u00d9\u2026\u00d9\u0160\u00d8\u00a9 \u00d8\u00a8\u00d8\u00b4\u00d8\u00a3\u00d9\u2020 \u00d8\u00a7\u00d9\u201e\u00d8\u00aa\u00d9\u02c6\u00d8\u00a7\u00d9\u0081\u00d8\u00b1 \u00d9\u02c6\u00d8\u00a7\u00d9\u201e\u00d9\u2026\u00d9\u02c6\u00d8\u00a7\u00d8\u00b9\u00d9\u0160\u00d8\u00af \u00d9\u02c6\u00d8\u00a7\u00d9\u201e\u00d8\u00ae\u00d8\u00b7\u00d9\u02c6\u00d8\u00a7\u00d8\u00aa \u00d8\u00a7\u00d9\u201e\u00d8\u00aa\u00d8\u00a7\u00d9\u201e\u00d9\u0160\u00d8\u00a9. \u00d9\u0160\u00d9\u2026\u00d9\u0192\u00d9\u2020\u00d9\u0192 \u00d8\u00a7\u00d9\u201e\u00d8\u00b1\u00d8\u00af \u00d8\u00b9\u00d9\u201e\u00d9\u2030 \u00d9\u2021\u00d8\u00b0\u00d9\u2021 \u00d8\u00a7\u00d9\u201e\u00d8\u00b1\u00d8\u00b3\u00d8\u00a7\u00d9\u201e\u00d8\u00a9 \u00d9\u201e\u00d8\u00b7\u00d8\u00b1\u00d8\u00ad \u00d8\u00a3\u00d9\u0160 \u00d8\u00b3\u00d8\u00a4\u00d8\u00a7\u00d9\u201e.',
    note: '\u00d9\u201e\u00d8\u00a7 \u00d9\u0160\u00d9\u201e\u00d8\u00b2\u00d9\u2026 \u00d8\u00a7\u00d9\u201e\u00d8\u00af\u00d9\u0081\u00d8\u00b9 \u00d8\u00b9\u00d8\u00a8\u00d8\u00b1 \u00d9\u2021\u00d8\u00b0\u00d9\u2021 \u00d8\u00a7\u00d9\u201e\u00d8\u00b1\u00d8\u00b3\u00d8\u00a7\u00d9\u201e\u00d8\u00a9\u00d8\u0152 \u00d9\u02c6\u00d9\u2021\u00d9\u0160 \u00d9\u201e\u00d8\u00a7 \u00d8\u00aa\u00d8\u00a4\u00d9\u0192\u00d8\u00af \u00d8\u00ad\u00d8\u00ac\u00d8\u00b2 \u00d9\u2026\u00d9\u201a\u00d8\u00b9\u00d8\u00af \u00d8\u00a3\u00d9\u02c6 \u00d8\u00a7\u00d8\u00b3\u00d8\u00aa\u00d9\u201e\u00d8\u00a7\u00d9\u2026 \u00d8\u00af\u00d9\u0081\u00d8\u00b9\u00d8\u00a9.',
    preview: '\u00d9\u201e\u00d9\u2026\u00d8\u00ad\u00d8\u00a9 \u00d8\u00b9\u00d9\u2020 \u00d8\u00a7\u00d9\u201e\u00d9\u2026\u00d9\u2020\u00d9\u2021\u00d8\u00ac \u00d8\u00a8\u00d8\u00a7\u00d9\u201e\u00d8\u00a5\u00d9\u2020\u00d8\u00ac\u00d9\u201e\u00d9\u0160\u00d8\u00b2\u00d9\u0160\u00d8\u00a9', link: '\u00d8\u00b9\u00d8\u00b1\u00d8\u00b6 \u00d8\u00aa\u00d9\u0081\u00d8\u00a7\u00d8\u00b5\u00d9\u0160\u00d9\u201e \u00d8\u00a7\u00d9\u201e\u00d8\u00a8\u00d8\u00b1\u00d9\u2020\u00d8\u00a7\u00d9\u2026\u00d8\u00ac', weeks: '\u00d8\u00a3\u00d8\u00b3\u00d8\u00a8\u00d9\u02c6\u00d8\u00b9\u00d8\u00a7\u00d9\u2039', ref: '\u00d8\u00a7\u00d9\u201e\u00d8\u00b1\u00d9\u201a\u00d9\u2026 \u00d8\u00a7\u00d9\u201e\u00d9\u2026\u00d8\u00b1\u00d8\u00ac\u00d8\u00b9\u00d9\u0160',
    invoice: '\u00d9\u2026\u00d8\u00b1\u00d8\u00ac\u00d8\u00b9 \u00d8\u00a7\u00d9\u201e\u00d9\u0081\u00d8\u00a7\u00d8\u00aa\u00d9\u02c6\u00d8\u00b1\u00d8\u00a9', practice: '\u00d8\u00aa\u00d8\u00af\u00d8\u00b1\u00d9\u0160\u00d8\u00a8 \u00d8\u00b9\u00d9\u2026\u00d9\u201e\u00d9\u0160',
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
  const references = [t.ref + ' \u00c2\u00b7 ' + reference, ...(invoice ? [t.invoice + ' \u00c2\u00b7 ' + invoice] : [])];
  const practicalExercise = modules[0]?.laboratory;
  const text = [
    'LionSec Hub Academy', title, greeting, t.thanks, t.next, ...references,
    course.title + ' \u00c2\u00b7 ' + course.weeks + ' ' + t.weeks, t.preview,
    ...modules.map((module, index) => `${index + 1}. ${module.title} \u00e2\u20ac\u201d ${module.focus}`),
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
  return { subject: title + ' \u00c2\u00b7 ' + course.title, html, text, reply_to: replyTo };
}



