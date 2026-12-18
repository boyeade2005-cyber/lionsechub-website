export const globalPages = [
  {
    path: '/global',
    title: 'Security across borders.',
    intro:
      'Remote-first security engineering and professional learning, scoped around your systems, jurisdiction and time zone.',
    group: 'Global delivery',
    kind: 'global',
  },
  {
    path: '/leadership',
    title: 'Technical purpose. Accountable leadership.',
    intro:
      'Meet the people shaping LionSec Hub’s engineering direction and standards of delivery.',
    group: 'Company',
    kind: 'leadership',
  },
  {
    path: '/leadership/adeboye-alade',
    title: 'Adeboye Alade',
    intro:
      'Founder of LionSec Hub. Building a global cybersecurity and advanced technology company through practical engineering and professional education.',
    group: 'Leadership',
    kind: 'founder',
  },
  {
    path: '/leadership/scott-altiparmak',
    title: 'Scott Altiparmak',
    intro:
      'Information Security & Digital Engagement Lead supporting cybersecurity education, technical content and international digital engagement.',
    group: 'Leadership',
    kind: 'scott',
  },
  {
    path: '/faculty',
    title: 'Teach the engineering behind security.',
    intro:
      'A faculty framework built around verified experience, practical mentorship and evidence-led learning.',
    group: 'LionSec Academy',
    kind: 'faculty',
  },
  {
    path: '/community',
    title: 'Different perspectives. Shared technical purpose.',
    intro:
      'An international community direction connecting professional learning, responsible research and applied security engineering.',
    group: 'Global community',
    kind: 'community',
  },
  {
    path: '/academy/community',
    title: 'Build capability together.',
    intro:
      'A learning culture of practical experiments, peer review, technical mentorship and documented progress.',
    group: 'LionSec Academy',
    kind: 'community',
  },
  {
    path: '/academy/start-here',
    title: 'Start with where you are.',
    intro:
      'Choose a practical route from your current knowledge to the security problems you want to solve.',
    group: 'Academy pathways',
    kind: 'pathways',
  },
  {
    path: '/academy/career-foundry',
    title: 'Turn learning into evidence.',
    intro:
      'Career Foundry connects role-based roadmaps, realistic practice, capstones and professional communication.',
    group: 'LionSec Academy',
    kind: 'foundry',
  },
  {
    path: '/global/middle-east',
    title: 'Security for the next era of regional infrastructure.',
    intro:
      'Explore proposed collaborations in quantum-safe infrastructure, sovereign AI assurance and advanced security education.',
    group: 'Middle East',
    kind: 'gulf',
  },
  {
    path: '/global/saudi-arabia',
    title: 'Engineering capability for long-term resilience.',
    intro:
      'A proposed Saudi engagement direction connecting security engineering, national talent development and applied research.',
    group: 'Saudi Arabia',
    kind: 'gulf',
  },
  {
    path: '/global/uae',
    title: 'Trust for a connected digital economy.',
    intro:
      'Explore potential UAE collaborations across financial security, AI assurance, critical infrastructure and advanced professional education.',
    group: 'United Arab Emirates',
    kind: 'gulf',
  },
  {
    path: '/initiatives/gulf-technology',
    title: 'LionSec Gulf Technology Initiative',
    intro:
      'A proposed investment and partnership initiative for security-native infrastructure, local capability development and applied intellectual property.',
    group: 'Strategic initiative · proposed',
    kind: 'gulf',
  },
  {
    path: '/investors',
    title: 'Invest in the engineering of trust.',
    intro:
      'Discuss strategic capital, research collaboration and commercial development around security problems with lasting technical significance.',
    group: 'Investor relations',
    kind: 'investors',
  },
  {
    path: '/partnerships',
    title: 'Build the next capability together.',
    intro:
      'Explore research collaboration, regional licensing, joint ventures and commercial partnerships with clear ownership and evidence requirements.',
    group: 'Strategic partnerships',
    kind: 'partnerships',
  },
  {
    path: '/technologies/ecosystem',
    title: 'A connected technology ecosystem.',
    intro:
      'Explore the platforms, standards and knowledge frameworks that shape modern security engineering.',
    group: 'Technologies',
    kind: 'ecosystem',
  },
] as const;
export type GlobalPage = (typeof globalPages)[number];
