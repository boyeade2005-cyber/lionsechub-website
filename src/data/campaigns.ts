import { programmes, type Programme } from './academy.js';

/**
 * Campaign configuration is intentionally explicit. A programme is included
 * only when its id is listed here and its catalogue status is currently
 * available; changing a programme to upcoming never silently opens it for a
 * campaign.
 */
export const january2027Campaign = {
  id: 'january-2027',
  title: 'January 2027 intake',
  timeZone: 'Africa/Lagos',
  timeZoneLabel: 'West Africa Time (WAT, UTC+1)',
  registrationOpensAt: '2026-12-17T23:00:00.000Z',
  earlyBirdClosesAt: '2026-12-31T22:59:59.000Z',
  registrationClosesAt: '2027-01-10T22:59:59.000Z',
  classesCommenceAt: '2027-01-10T23:00:00.000Z',
  confirmedProgrammeIds: [
    'cybersecurity-foundations',
    'cybersecurity-technical-fast-track',
    'ai-security-foundations',
    'cloud-security-engineering-aws-azure',
    'iso-27001-implementation-readiness',
    'python-for-cybersecurity-automation',
    'secure-software-development',
    'digital-forensics-incident-response',
  ],
  earlyBird: {
    enabled: false,
    label: 'Early-bird pricing is not active; the approved invoice confirms the amount payable.',
  },
} as const;

export type Campaign = typeof january2027Campaign;
export type CampaignPhase =
  | 'before_open'
  | 'early_bird'
  | 'standard'
  | 'closed'
  | 'in_session';

export function campaignProgrammes(campaign: Campaign): readonly Programme[] {
  const ids = new Set<string>(campaign.confirmedProgrammeIds);
  return programmes.filter(
    (programme) => ids.has(programme.id) && programme.status === 'available',
  );
}

export function campaignPhase(
  campaign: Campaign = january2027Campaign,
  now = Date.now(),
): CampaignPhase {
  const time = now;
  if (time < Date.parse(campaign.registrationOpensAt)) return 'before_open';
  if (time <= Date.parse(campaign.earlyBirdClosesAt)) return 'early_bird';
  if (time <= Date.parse(campaign.registrationClosesAt)) return 'standard';
  if (time < Date.parse(campaign.classesCommenceAt)) return 'closed';
  return 'in_session';
}

export function campaignRegistrationOpen(
  campaign: Campaign = january2027Campaign,
  now = Date.now(),
) {
  const phase = campaignPhase(campaign, now);
  return phase === 'early_bird' || phase === 'standard';
}

export function campaignDeadlineCopy(
  value: string,
  timeZone = january2027Campaign.timeZone,
  locale = 'en-NG',
) {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(new Date(value));
}
