import { programmes } from '../../data/academy.js';
import { detailsFor } from '../../data/academy-details.js';
import type { Submission, CampaignRegistration } from './validation.js';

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
    hello: 'Bonjour', application: 'Candidature reçue', registration: 'Demande d’inscription reçue pour janvier 2027',
    interest: 'Demande reçue', research_enquiry: 'Demande de recherche reçue',
    thanks: 'Merci de votre intérêt pour LionSec Hub Academy.',
    next: 'Notre équipe vous écrira pour préciser les disponibilités, les dates et les prochaines étapes. Vous pouvez répondre à ce message.',
    note: 'Aucun paiement n’est demandé dans ce message. Il ne confirme ni votre place ni votre paiement.',
    preview: 'Aperçu du programme en anglais', link: 'Consulter le programme', weeks: 'semaines', ref: 'Référence',
    invoice: 'Référence de facture', practice: 'Exercice pratique',
  },
  ar: {
    hello: 'مرحباً', application: 'تلقينا طلبك', registration: 'تلقينا طلب تسجيلك لدورة يناير 2027',
    interest: 'تم تسجيل اهتمامك', research_enquiry: 'تلقينا استفسارك البحثي',
    thanks: 'شكراً لاختيارك أكاديمية LionSec Hub.',
    next: 'سيراسلك فريق الأكاديمية بشأن التوافر والمواعيد والخطوات التالية. يمكنك الرد على هذه الرسالة لطرح أي سؤال.',
    note: 'لا يلزم الدفع عبر هذه الرسالة، وهي لا تؤكد حجز مقعد أو استلام دفعة.',
    preview: 'لمحة عن المنهج بالإنجليزية', link: 'عرض تفاصيل البرنامج', weeks: 'أسبوعاً', ref: 'الرقم المرجعي',
    invoice: 'مرجع الفاتورة', practice: 'تدريب عملي',
  },
};

function escape(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

export function academyReply(
  data: Submission | CampaignRegistration, reference: string, invoice?: string,
) {
  const course = programmes.find((p) => p.id === data.programme);
  if (!course) throw new Error('Unknown Academy programme');
  const lang = data.language ?? 'en';
  const t = copy[lang];
  const title = data.kind === 'registration' ? t.registration : t[data.purpose ?? 'application'];
  const modules = detailsFor(course).modules.slice(0, 3);
  const origin = 'https://lionsechub.vercel.app';
  const url = origin + '/academy/programmes/' + encodeURIComponent(course.id);
  const contact = 'lionsechub@gmail.com';
  const greeting = t.hello + ' ' + data.name.trim().split(/\s+/)[0] + ',';
  const refs = [t.ref + ' · ' + reference, ...(invoice ? [t.invoice + ' · ' + invoice] : [])];
  const practice = modules[0]?.laboratory;
  const text = [
    'LionSec Hub Academy', title, greeting, t.thanks, t.next, ...refs,
    course.title + ' · ' + course.weeks + ' ' + t.weeks, t.preview,
    ...modules.map((m, i) => (i + 1) + '. ' + m.title + ' — ' + m.focus),
    ...(practice ? [t.practice, practice] : []),
    t.link + ' ' + url, t.note, contact, 'WhatsApp +234 810 754 9232',
  ].join('\n\n');
  const html = `<!doctype html>
<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title></head>
<body style="margin:0;background:#edf1f5;color:#12263e;font:16px/1.5 Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="padding:18px 8px">
<table role="presentation" align="center" width="100%" cellpadding="0" cellspacing="0" style="max-width:596px;background:white;border-top:5px solid #ebb947">
<tr><td style="background:#081d35;color:white;padding:24px">
<table role="presentation" cellspacing="0" cellpadding="0"><tr>
<td><img src="${origin}/assets/logo.png" width="54" height="54" alt="" style="display:block;background:#fff;border-radius:8px"></td>
<td style="padding:0 14px;font-size:20px;font-weight:bold">LionSec Hub<br><span style="color:#f6ca65;font-size:11px;letter-spacing:3px">ACADEMY</span></td>
</tr></table>
<h1 style="margin:22px 0 6px;font-size:28px;line-height:1.2">${title}</h1>
<div style="color:#c4d6e6;font-size:13px;overflow-wrap:anywhere">${refs.map(escape).join('<br>')}</div></td></tr>
<tr><td style="padding:22px 24px 8px">
<strong>${escape(greeting)}</strong>
<p style="margin:6px 0 18px">${t.thanks} ${t.next}</p>
<div style="background:#eff4f8;padding:18px;border-bottom:3px solid #ebb947">
<strong style="font-size:13px;color:#365571">${t.preview} &nbsp; / &nbsp; ${course.weeks} ${t.weeks}</strong>
<h2 dir="ltr" style="margin:6px 0 10px;font-size:21px;line-height:1.25">${escape(course.title)}</h2>
<table dir="ltr" lang="en" role="presentation" cellpadding="0" cellspacing="0" width="100%">
${modules.map((m,i) => `<tr><td valign="top" width="34" style="padding:8px 0;color:#926109;font-weight:bold">0${i+1}</td>
<td style="padding:8px 0;font-size:15px;line-height:1.4"><strong>${escape(m.title)}</strong><br>${escape(m.focus)}</td></tr>`).join('')}
</table></div>
${practice ? `<p style="font-size:15px"><strong>${t.practice}</strong><br><span lang="en" dir="ltr">${escape(practice)}</span></p>` : ''}
<a href="${url}" style="display:inline-block;background:#f5c65a;color:#081d35;font-size:15px;font-weight:bold;text-decoration:none;padding:12px 18px;border-radius:5px">${t.link}</a>
<p style="font-size:13px;color:#49617a">${t.note}</p></td></tr>
<tr><td dir="ltr" style="background:#081d35;padding:18px 24px;font-size:14px;color:white">
<strong>LionSec Hub Academy</strong><br><a style="color:#f6ca65" href="mailto:${contact}">${contact}</a> &nbsp;
<a style="color:#fff" href="https://wa.me/2348107549232">WhatsApp +234 810 754 9232</a></td></tr>
</table></td></tr></table></body></html>`;
  return { subject: title + ' · ' + course.title, html, text, reply_to: contact };
}
