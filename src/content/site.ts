export interface Page {
  path: string;
  title: string;
  intro: string;
  group: string;
  sections?: readonly [string, string][];
  links?: readonly Page[];
  status?: string;
}
const page = (
  path: string,
  title: string,
  intro: string,
  group: string,
  sections?: Page['sections'],
): Page => ({ path, title, intro, group, sections });
export const solutions = [
  page(
    '/service-cyber-defence',
    'Advanced cyber defence',
    'Assess detection coverage, incident readiness and recovery priorities across critical systems.',
    'Solutions',
  ),
  page(
    '/quantum-security',
    'Quantum security',
    'Protect long-lived data and prepare enterprise trust infrastructure for post-quantum transition.',
    'Flagship discipline',
    [
      [
        'Harvest now, decrypt later',
        'Adversaries can retain encrypted traffic for future decryption. Prioritize long-lived confidential data and dependencies with lengthy replacement cycles.',
      ],
      [
        'Three different disciplines',
        'Post-quantum cryptography runs on conventional computing platforms. Quantum key distribution uses physical channels and still requires authentication and implementation assurance. Quantum computing hardware is a separate discipline.',
      ],
    ],
  ),
  page(
    '/service-ai-security',
    'AI security & assurance',
    'Build safeguards around models, data, application interfaces and agents.',
    'Flagship discipline',
    [
      [
        'Evidence across the model lifecycle',
        'Define ownership, evaluate model and data provenance, document threats and verify controls before expanding access.',
      ],
    ],
  ),
  page(
    '/service-offensive-security',
    'Offensive security',
    'Commission authorized assessments with clear scope, actionable reporting and remediation verification.',
    'Solutions',
  ),
  page(
    '/service-defence',
    'Defence & national security technology',
    'Discuss security architecture, resilience and assurance requirements in regulated environments.',
    'Solutions',
  ),
  page(
    '/service-financial-intelligence',
    'Financial security engineering',
    'Assess transaction controls, fraud exposure and resilience in financial workflows.',
    'Solutions',
  ),
  page(
    '/service-grc',
    'Governance, risk & compliance',
    'Map security requirements to controls, ownership and evidence.',
    'Solutions',
  ),
  page(
    '/service-secure-engineering',
    'Secure engineering',
    'Design resilient cloud, application and infrastructure controls across the delivery lifecycle.',
    'Solutions',
  ),
  page(
    '/data-protection',
    'Data protection engineering',
    'Translate privacy and information-handling requirements into technical controls.',
    'Solutions',
  ),
];
export const industries = [
  [
    'banking',
    'Banking & finance',
    'Protect payments, customer identity and financial trust infrastructure.',
  ],
  [
    'defence',
    'Defence & national security',
    'Evaluate mission dependencies and supplier assurance.',
  ],
  [
    'government',
    'Government & public institutions',
    'Prioritize resilient digital services and accountable controls.',
  ],
  [
    'telecoms',
    'Telecommunications',
    'Assess network exposure, identity boundaries and continuity.',
  ],
  [
    'energy',
    'Energy & critical infrastructure',
    'Balance operational safety, segregation and recovery.',
  ],
  [
    'healthcare',
    'Healthcare',
    'Protect clinical continuity and sensitive information.',
  ],
  [
    'enterprise',
    'Enterprise technology',
    'Align product, cloud and identity security with business risk.',
  ],
].map(([slug, title, intro]) =>
  page('/industry-' + slug, title, intro, 'Industries'),
);
export const quantum = [
  page(
    '/post-quantum-cryptography',
    'Post-quantum cryptography',
    'Adopt standardized cryptographic primitives designed for a post-quantum threat model.',
    'Quantum security',
    [
      [
        'FIPS 203 · ML-KEM',
        'A key encapsulation mechanism for establishing a shared secret. Evaluate protocol interoperability and key management as part of implementation.',
      ],
      [
        'FIPS 204 · ML-DSA',
        'A module-lattice-based digital signature standard for authenticity and integrity.',
      ],
      [
        'FIPS 205 · SLH-DSA',
        'A stateless hash-based digital signature standard. Evaluate signature size and performance in the intended environment.',
      ],
    ],
  ),
  page(
    '/quantum-security/cryptographic-agility',
    'Cryptographic agility',
    'Build the ability to inventory, replace and validate cryptographic dependencies.',
    'Quantum security',
    [
      [
        'Separate policy and implementation',
        'Identify algorithms, libraries, protocols, certificates and hardware boundaries. Assign owners and document exceptions.',
      ],
      [
        'Validate transitions',
        'Define interoperability, rollout, rollback, and monitoring before replacing critical dependencies.',
      ],
    ],
  ),
  page(
    '/quantum-security/migration',
    'Post-quantum migration',
    'Build a roadmap around data lifetimes, dependencies and operational risk.',
    'Quantum security',
    [
      [
        'Discover and prioritize',
        'Inventory cryptography across applications, protocols, data stores and suppliers. Prioritize data with a long confidentiality lifetime.',
      ],
      [
        'Pilot safely',
        'Validate compatibility and performance under controlled conditions before expansion.',
      ],
    ],
  ),
  page(
    '/research/quantum',
    'Quantum security research',
    'Research directions include cryptographic discovery and migration assurance.',
    'Research direction',
  ),
];
export const agentic = page(
  '/agentic-ai-security',
  'Agentic AI security',
  'Design accountable boundaries for AI systems that invoke tools and make decisions.',
  'AI security',
  [
    [
      'Agent identity and tool permissions',
      'Give each agent a verifiable identity and scope tool and data access at an independent policy boundary.',
    ],
    [
      'Human approval and AI governance',
      'Set operational limits, ownership and approval requirements for sensitive actions.',
    ],
    [
      'Prompt injection defence and auditability',
      'Treat outside content as untrusted. Separate instructions from evidence, validate tool requests, evaluate model safeguards and record security-relevant decisions.',
    ],
  ],
);
export const technologies = [
  [
    'quantumguard',
    'QuantumGuard',
    'Concept-stage cryptographic intelligence for enterprise migration.',
    'Combine dependency discovery, traceable evidence and risk prioritization.',
  ],
  [
    'agentshield',
    'AgentShield',
    'Concept-stage runtime controls for accountable AI agents.',
    'Separate agent identity, authorization, human approvals and audit events from model decisions.',
  ],
  [
    'cryptosight',
    'CryptoSight',
    'Concept-stage inventory of cryptographic dependencies.',
    'Normalize observations from software and infrastructure into traceable inventory records.',
  ],
  [
    'sentinel',
    'Sentinel',
    'Concept-stage operational security evidence and triage.',
    'Correlate defensive signals with asset context and reviewable incident evidence.',
  ],
  [
    'nexus',
    'Nexus',
    'Concept-stage dependency intelligence for complex infrastructure.',
    'Represent assets, ownership and trust relationships in an evidence-linked graph.',
  ],
].map(([slug, title, intro, design]) => ({
  ...page('/technologies/' + slug, title, intro, 'Technology initiative', [
    ['Concept architecture', design],
  ]),
  status: 'Concept',
}));
export const montevia = {
  ...page(
    '/ventures/montevia',
    'Montevia',
    'Security-native financial infrastructure in development.',
    'Venture',
    [
      [
        'Long-term design direction',
        'Protected balances, financial firewall controls, transaction risk intelligence, multi-currency financial services, cross-border payments, cryptographic resilience and advanced identity protection.',
      ],
      [
        'Development status',
        'The concept requires architecture and regulatory review. This website offers no accounts, balances, transfers or live financial services.',
      ],
    ],
  ),
  status: 'Under development',
};
export const research = [
  [
    'labs',
    'Research labs',
    'Research directions in resilient infrastructure, AI assurance and quantum readiness.',
  ],
  [
    'publications',
    'Technical publications',
    'Technical publications are added with a defined scope, sources, authorship and publication date.',
  ],
  [
    'demonstrations',
    'Engineering demonstrations',
    'Engineering demonstrations explain their assumptions, synthetic data and operating boundaries.',
  ],
  [
    'open-source',
    'Open-source projects',
    'Open-source projects are listed with their licence, repository and maintenance status.',
  ],
  [
    'security-intelligence',
    'Security intelligence',
    'Security intelligence is presented with source context, confidence and clear defensive use.',
  ],
  [
    'partnerships',
    'Research partnerships',
    'Discuss research collaboration, engineering demonstrations or a strategic investment enquiry.',
  ],
  [
    'insights',
    'Emerging technology insights',
    'Emerging technology analysis separates established evidence from future research questions.',
  ],
].map(([slug, title, intro]) =>
  page('/research/' + slug, title, intro, 'Research'),
);
const index = (
  path: string,
  title: string,
  intro: string,
  links: Page[],
): Page => ({ ...page(path, title, intro, title), links });
export const pages: Page[] = [
  ...solutions.map((item) =>
    item.path === '/quantum-security'
      ? { ...item, links: [...quantum, technologies[0]] }
      : item.path === '/service-ai-security'
        ? { ...item, links: [agentic, technologies[1]] }
        : item,
  ),
  ...industries,
  ...quantum,
  ...research,
  ...technologies,
  { ...agentic, links: [technologies[1]] },
  montevia,
  index(
    '/services',
    'Solutions',
    'Scope enterprise security work around critical assets and the decisions that protect them.',
    solutions,
  ),
  index(
    '/industries',
    'Industries',
    'Security considerations for complex and regulated operating environments.',
    industries,
  ),
  index(
    '/research',
    'Research',
    'Engineering directions, publications and future demonstrations.',
    [...research, quantum[3]],
  ),
  index(
    '/technologies',
    'Technologies',
    'Technology directions with distinct research and development objectives.',
    [...technologies, montevia],
  ),
  index(
    '/ventures',
    'Ventures',
    'Technology development beyond enterprise engagements.',
    [montevia, research[5]],
  ),
  page(
    '/about',
    'LionSec Hub',
    'A global cybersecurity and advanced technology company registered in Nigeria.',
    'Company',
    [
      [
        'Corporate identity',
        'LionSec Hub is a Nigerian limited liability company. International engagements are scoped around delivery requirements and the relevant jurisdiction.',
      ],
    ],
  ),
  page(
    '/careers',
    'Careers',
    'Follow LionSec Hub for future opportunities.',
    'Company',
  ),
  page(
    '/proposal',
    'Request a Proposal',
    'Describe your organization, the scope of work and the outcome you need.',
    'Enterprise engagements',
  ),
  page(
    '/trust',
    'Trust centre',
    'Scope, authorization and evidence guide our security work.',
    'Company',
  ),
  page(
    '/privacy',
    'Privacy policy',
    'Information handling for website and enquiry interactions.',
    'Legal',
    [
      [
        'Enquiries',
        'When you choose to contact us by email, we receive information you include in your message. Share only the information needed for your enquiry.',
      ],
      [
        'Privacy requests',
        'Contact LionSec Hub through the proposal page to ask about the handling of information you submitted.',
      ],
    ],
  ),
  page(
    '/student-privacy',
    'Student privacy',
    'Individual publication consent is separate from enrolment.',
    'Legal',
    [
      [
        'Student work and identity',
        'Student materials require documented review and permission before publication. Enrolment does not authorize publication of a student’s identity, photographs or work.',
      ],
    ],
  ),
  page(
    '/terms',
    'Terms of service',
    'Enterprise scope and Academy terms are confirmed through the applicable agreement.',
    'Legal',
    [
      [
        '1. Acceptance',
        'By using this website you agree to these terms. If you do not agree, please do not use the site.',
      ],
      [
        '2. Website content',
        'Content on this site - including service descriptions, course information, pricing and research material - is provided for general information. It does not constitute a binding offer. Formal engagements require a signed proposal or agreement.',
      ],
      [
        '3. Professional services',
        'All security services are delivered under written scope and authorisation. We perform only lawful, authorised work. Pricing for corporate services is quotation-based and provided after scoping.',
      ],
      [
        '4. Academy',
        'Programme details, durations and fees are subject to change. Enrolment is confirmed on payment of the applicable registration amount and cohort availability. External certification exam fees, hardware and internet are excluded unless stated.',
      ],
      [
        '5. Acceptable use',
        'You must not misuse this site, attempt unauthorised access, or submit false information through our forms.',
      ],
      [
        '6. Intellectual property',
        'LionSec Hub branding and original material are protected. Third-party photography remains subject to its applicable licence.',
      ],
      [
        '7. Limitation of liability',
        'The site is provided "as is". To the extent permitted by law, LionSec Hub is not liable for indirect or consequential losses arising from use of the website.',
      ],
      [
        '8. Governing law',
        'These terms are governed by the laws of the Federal Republic of Nigeria.',
      ],
      ['9. Contact', 'lionsechub@gmail.com · +234 810 754 9232'],
    ],
  ),
  page(
    '/curriculum',
    'Academy curriculum',
    'Review programme duration, availability and learning objectives in the Academy catalogue.',
    'Academy',
  ),
  page(
    '/academy/admissions',
    'Academy admissions',
    'Ask about a cohort, register interest or discuss research participation.',
    'Academy',
    [
      [
        'Technical Fast-Track',
        'Prior IT, Linux and networking knowledge is verified through an admission skills assessment. Contact admissions to confirm cohort capacity.',
      ],
    ],
  ),
];
export const navigation = [
  {
    label: 'Company',
    href: '/about',
    links: pages.filter((p) => ['/trust', '/careers'].includes(p.path)),
  },
  { label: 'Solutions', href: '/services', links: [...solutions, agentic] },
  { label: 'Industries', href: '/industries', links: industries },
  {
    label: 'Technologies',
    href: '/technologies',
    links: [
      solutions[1],
      quantum[0],
      quantum[1],
      quantum[2],
      agentic,
      ...technologies,
    ],
  },
  {
    label: 'Research',
    href: '/research',
    links: [research[0], research[1], research[2]],
  },
  {
    label: 'Academy',
    href: '/academy',
    links: [
      { path: '/academy/admissions', title: 'Admissions' },
      { path: '/academy/payment-plans', title: 'Payment plans' },
      { path: '/academy/tuition', title: 'Tuition' },
      { path: '/academy/corporate-training', title: 'Corporate training' },
      { path: '/settings', title: 'Country and currency' },
    ],
  },
  { label: 'Ventures', href: '/ventures', links: [montevia] },
];
