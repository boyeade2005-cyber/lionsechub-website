import { programmes, plans } from '../../data/academy.js';
import { countryCodes } from '../../data/regions.js';
import {
  campaignProgrammes,
  january2027Campaign,
} from '../../data/campaigns.js';
export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(code);
  }
}
export interface Submission {
  kind: 'admission' | 'investor' | 'enterprise';
  name: string;
  email: string;
  country: string;
  language: 'en' | 'fr' | 'ar';
  programme?: string;
  purpose?: 'application' | 'interest' | 'research_enquiry';
  experience?: string;
  mode?: string;
  cohort?: string;
  plan?: string;
  message: string;
  consent: true;
}
export interface CampaignRegistration {
  kind: 'registration';
  campaign: 'january-2027';
  name: string;
  email: string;
  whatsapp: string;
  country: string;
  language: 'en' | 'fr' | 'ar';
  programme: string;
  plan: string;
  experience?: 'beginner' | 'intermediate' | 'professional';
  message: string;
  consent: true;
}
function text(v: unknown, min: number, max: number) {
  if (
    typeof v !== 'string' ||
    v.trim().length < min ||
    v.length > max ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v)
  )
    throw new HttpError(422, 'invalid_fields');
  return v.trim();
}
export function validateSubmission(raw: unknown): Submission {
  if (!raw || typeof raw !== 'object')
    throw new HttpError(422, 'invalid_fields');
  const v = raw as Record<string, unknown>;
  if (
    !['admission', 'investor', 'enterprise'].includes(String(v.kind)) ||
    v.consent !== true
  )
    throw new HttpError(422, 'consent_required');
  const email = text(v.email, 3, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new HttpError(422, 'invalid_email');
  const country = text(v.country, 2, 2).toUpperCase();
  if (!countryCodes.includes(country))
    throw new HttpError(422, 'invalid_country');
  const language = ['en', 'fr', 'ar'].includes(String(v.language))
    ? (v.language as Submission['language'])
    : 'en';
  const result: Submission = {
    kind: v.kind as Submission['kind'],
    name: text(v.name, 2, 100),
    email,
    country,
    language,
    message: text(v.message ?? '', 0, 2000),
    consent: true,
  };
  if (v.kind === 'admission') {
    const programme = programmes.find((p) => p.id === v.programme);
    if (!programme) throw new HttpError(422, 'invalid_programme');
    if (
      !['beginner', 'intermediate', 'professional'].includes(
        String(v.experience),
      ) ||
      !['remote-live', 'corporate-cohort'].includes(String(v.mode))
    )
      throw new HttpError(422, 'invalid_preferences');
    const allowed = [
      'Full payment',
      'Request a custom schedule',
      ...Object.keys(plans[programme.id as keyof typeof plans] ?? {}),
    ];
    if (!allowed.includes(String(v.plan)))
      throw new HttpError(422, 'invalid_plan');
    Object.assign(result, {
      programme: programme.id,
      purpose:
        programme.status === 'available'
          ? 'application'
          : programme.status === 'upcoming'
            ? 'interest'
            : 'research_enquiry',
      experience: v.experience,
      mode: v.mode,
      cohort: text(v.cohort, 1, 100),
      plan: v.plan,
    });
  }
  return result;
}

export function validateRegistration(raw: unknown): CampaignRegistration {
  if (!raw || typeof raw !== 'object')
    throw new HttpError(422, 'invalid_fields');
  const v = raw as Record<string, unknown>;
  if (v.kind !== 'registration' || v.campaign !== 'january-2027' || v.consent !== true)
    throw new HttpError(422, 'consent_required');
  const email = text(v.email, 3, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new HttpError(422, 'invalid_email');
  const country = text(v.country, 2, 2).toUpperCase();
  if (!countryCodes.includes(country)) throw new HttpError(422, 'invalid_country');
  const programme = campaignProgrammes(january2027Campaign).find(
    (item) => item.id === v.programme,
  );
  if (!programme) throw new HttpError(422, 'invalid_campaign_programme');
  const allowedPlans = [
    'Full payment',
    'Request a custom schedule',
    ...Object.keys(plans[programme.id as keyof typeof plans] ?? {}),
  ];
  if (!allowedPlans.includes(String(v.plan)))
    throw new HttpError(422, 'invalid_plan');
  const experience = v.experience ? String(v.experience) : undefined;
  if (
    experience &&
    !['beginner', 'intermediate', 'professional'].includes(experience)
  )
    throw new HttpError(422, 'invalid_experience');
  const whatsapp = text(v.whatsapp, 7, 32);
  if (!/^\+?[0-9 ()-]{7,31}$/.test(whatsapp))
    throw new HttpError(422, 'invalid_whatsapp');
  const language = ['en', 'fr', 'ar'].includes(String(v.language))
    ? (v.language as CampaignRegistration['language'])
    : 'en';
  return {
    kind: 'registration',
    campaign: 'january-2027',
    name: text(v.name, 2, 100),
    email,
    whatsapp,
    country,
    language,
    programme: programme.id,
    plan: String(v.plan),
    ...(experience ? { experience: experience as CampaignRegistration['experience'] } : {}),
    message: text(v.message ?? '', 0, 2000),
    consent: true,
  };
}
