export const organization = {
  name: 'LionSec Hub',
  legalDescription:
    'Independent cybersecurity and advanced security engineering organization registered in Nigeria.',
  description:
    'Independent cybersecurity and advanced security engineering organization working across cyber defence, AI security, quantum-safe resilience, secure engineering and applied research.',
  url: 'https://lionsechub.com/',
  logoPath: '/assets/logo.png',
  linkedin: 'https://www.linkedin.com/company/lionsec-hub/',
  founder: {
    name: 'Adeboye Alade',
    title: 'Founder & Curriculum & Training Lead',
    profilePath: '/leadership/adeboye-alade',
  },
  areas: [
    'cyber defence',
    'AI and agentic-system security',
    'post-quantum readiness',
    'secure engineering',
    'professional education',
    'applied research',
  ],
} as const;

export const publicFacts = [
  ['Organization', organization.name],
  ['Primary focus', organization.description],
  ['Registration', organization.legalDescription],
  ['Delivery model', 'Remote-first engagements scoped to authorization, jurisdiction and contractual requirements.'],
  ['Academy', 'Professional cybersecurity and advanced technology education with 53 catalogue programmes.'],
  ['Montevia', 'Security-first financial technology venture under development; no live financial services are offered on this website.'],
] as const;
