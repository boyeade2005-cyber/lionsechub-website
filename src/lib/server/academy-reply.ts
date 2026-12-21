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
  hello: 'Hello',
  application: 'Application received',
  registration: 'January 2027 registration received',
  interest: 'Interest recorded',
  research: 'Research enquiry received',
  thanks: 'Thank you for choosing LionSec Hub Academy.',
  next: 'Our Academy team will email you about availability, dates and next steps. You can reply to this email with any questions.',
  note: 'No payment is due from this email. Your place and payment have not been confirmed.',
  preview: 'Curriculum preview',
  link: 'View programme details',
  weeks: 'weeks',
  reference: 'Reference',
  invoice: 'Invoice reference',
  practice: 'Practical exercise',
};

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
  const origin = safeOrigin(options.origin);
  const programmeUrl = origin + '/academy/programmes/' + encodeURIComponent(course.id);
  const replyTo = options.replyTo || DEFAULT_REPLY_TO;
  const purpose = 'purpose' in data ? data.purpose : undefined;
  const title = data.kind === 'registration'
    ? copy.registration
    : purpose === 'interest'
      ? copy.interest
      : purpose === 'research_enquiry'
        ? copy.research
        : copy.application;
  const modules = detailsFor(course).modules.slice(0, 3);
  const greeting = copy.hello + ' ' + data.name.trim().split(/\s+/)[0] + ',';
  const references = [copy.reference + ' - ' + reference, ...(invoice ? [copy.invoice + ' - ' + invoice] : [])];
  const practicalExercise = modules[0]?.laboratory;
  const text = [
    'LionSec Hub Academy', title, greeting, copy.thanks, copy.next, ...references,
    course.title + ' - ' + course.weeks + ' ' + copy.weeks, copy.preview,
    ...modules.map((module, index) => `${index + 1}. ${module.title} - ${module.focus}`),
    ...(practicalExercise ? [copy.practice, practicalExercise] : []),
    copy.link + ': ' + programmeUrl, copy.note, replyTo, 'WhatsApp ' + DEFAULT_WHATSAPP,
  ].join('\n\n');
  const htmlTitle = escape(title);
  const html = `<!doctype html>
<html lang="en" dir="${data.language === 'ar' ? 'rtl' : 'ltr'}"><head>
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
<p style="margin:6px 0 18px">${escape(copy.thanks)} ${escape(copy.next)}</p>
<div style="background:#eff4f8;padding:18px;border-bottom:3px solid #ebb947">
<strong style="font-size:13px;color:#365571">${escape(copy.preview)} / ${escape(String(course.weeks))} ${escape(copy.weeks)}</strong>
<h2 style="margin:6px 0 10px;font-size:21px;line-height:1.25">${escape(course.title)}</h2>
<table role="presentation" cellpadding="0" cellspacing="0" width="100%">
${modules.map((module, index) => `<tr><td valign="top" width="34" style="padding:8px 0;color:#926109;font-weight:bold">0${index + 1}</td><td style="padding:8px 0;font-size:15px;line-height:1.4"><strong>${escape(module.title)}</strong><br>${escape(module.focus)}</td></tr>`).join('')}
</table></div>
${practicalExercise ? `<p style="font-size:15px"><strong>${escape(copy.practice)}</strong><br>${escape(practicalExercise)}</p>` : ''}
<a href="${escape(programmeUrl)}" style="display:inline-block;background:#f5c65a;color:#081d35;font-size:15px;font-weight:bold;text-decoration:none;padding:12px 18px;border-radius:5px">${escape(copy.link)}</a>
<p style="font-size:13px;color:#49617a">${escape(copy.note)}</p></td></tr>
<tr><td style="background:#081d35;padding:18px 24px;font-size:14px;color:#fff"><strong>LionSec Hub Academy</strong><br><a style="color:#f6ca65" href="mailto:${escape(replyTo)}">${escape(replyTo)}</a> &nbsp;<a style="color:#fff" href="https://wa.me/2348107549232">WhatsApp ${escape(DEFAULT_WHATSAPP)}</a></td></tr>
</table></td></tr></table></body></html>`;
  return { subject: title + ' - ' + course.title, html, text, reply_to: replyTo };
}

