type Step = readonly [label: string, input: string, evidence: string];
interface Experience {
  kicker: string;
  headline: string;
  theme: 'shield' | 'standards' | 'agility' | 'migration' | 'agent' | 'finance';
  diagram: readonly string[];
  focus: string;
  research: string;
  steps: readonly Step[];
}
export const experiences: Record<string, Experience | undefined> = {
  '/quantum-security': {
    kicker: 'Flagship discipline',
    headline: 'Design trust for a post-quantum world.',
    theme: 'shield',
    diagram: ['Data lifetime', 'Trust dependencies', 'Migration priority'],
    focus:
      'Rank assets by confidentiality lifetime and replacement lead time. Include data at rest, public-facing protocols, signing systems, firmware and vendor dependencies.',
    research:
      'Investigate discovery coverage, algorithm interoperability and implementation assurance. Separate standardized algorithms from emerging protocol profiles, implementation claims and optical research.',
    steps: [
      [
        'Scope long-lived information',
        'Start with confidentiality requirements and the remaining lifetime of protected data.',
        'Data classes, retention horizons and system owners.',
      ],
      [
        'Map cryptographic exposure',
        'Identify public-key dependencies in key establishment and signatures.',
        'Protocol, library, certificate and supplier inventory.',
      ],
      [
        'Plan a transition',
        'Test replacement options in representative services before rolling out changes.',
        'A prioritized roadmap with pilot acceptance and rollback criteria.',
      ],
    ],
  },
  '/post-quantum-cryptography': {
    kicker: 'Cryptographic standards',
    headline: 'Choose primitives by the job they do.',
    theme: 'standards',
    diagram: [
      'ML-KEM · key establishment',
      'ML-DSA · signatures',
      'SLH-DSA · signatures',
    ],
    focus:
      'Separate key establishment from authentication. ML-KEM establishes shared secrets. ML-DSA and SLH-DSA provide digital signatures with different design approaches and deployment tradeoffs.',
    research:
      'Compare interoperability, implementation maturity, signature sizes and platform constraints in the intended protocol context.',
    steps: [
      [
        'Establish a shared secret',
        'A client and server need keys for an encrypted session. Apply the approved protocol profile using a key encapsulation mechanism.',
        'Profile identifier, interoperability checks and shared-secret lifecycle.',
      ],
      [
        'Authenticate software artifacts',
        'A deployment pipeline needs to check artifact authenticity and integrity. Evaluate signature options for its trust and update model.',
        'Verifier compatibility, key management and signature-size budget.',
      ],
      [
        'Validate the implementation',
        'Standard selection is one part of deployment. Review library maturity and protocol integration.',
        'Integration tests, version inventory and configuration controls.',
      ],
    ],
  },
  '/quantum-security/cryptographic-agility': {
    kicker: 'Cryptographic agility',
    headline: 'Make cryptographic change repeatable.',
    theme: 'agility',
    diagram: ['Policy', 'Provider interface', 'Versioned dependencies'],
    focus:
      'Separate policy from mechanism. Version cryptographic configuration, identify consumers and document constrained hardware or vendor dependencies.',
    research:
      'Evaluate whether architecture inventories remain accurate over time and whether changes can be measured through control-plane evidence.',
    steps: [
      [
        'Set policy',
        'Define approved profiles and exceptions before a system change.',
        'Policy version, owner and time-limited exception record.',
      ],
      [
        'Replace a dependency',
        'Introduce a compatible provider into a representative test environment.',
        'Dependency diff and interoperability results.',
      ],
      [
        'Measure and roll back',
        'Evaluate failure signals and document when operators should revert.',
        'Telemetry, rollback criteria and time to recovery.',
      ],
    ],
  },
  '/quantum-security/migration': {
    kicker: 'Migration engineering',
    headline: 'Sequence change without losing continuity.',
    theme: 'migration',
    diagram: ['Discover', 'Prioritize', 'Pilot', 'Operate'],
    focus:
      'Plan by dependency and operational criticality. Evaluate certificates, network paths and service consumers together to reduce interoperability failures.',
    research:
      'Measure handshake cost, certificate size and behavior across library, protocol and appliance versions before making production claims.',
    steps: [
      [
        'Discover a dependency chain',
        'A representative service relies on certificates, an ingress layer and application libraries. Capture each owner and protocol boundary.',
        'A dependency map and current configuration baseline.',
      ],
      [
        'Pilot a compatible change',
        'Test on a representative estate with explicit performance and interoperability acceptance criteria.',
        'Pilot results and unresolved compatibility constraints.',
      ],
      [
        'Roll out with gates',
        'Deploy in stages with rollback and monitoring for client and appliance compatibility.',
        'Change record, fallback plan and updated inventory.',
      ],
    ],
  },
  '/agentic-ai-security': {
    kicker: 'Flagship discipline',
    headline: 'Define the limits of autonomous action.',
    theme: 'agent',
    diagram: [
      'Agent identity',
      'Policy evaluation',
      'Human approval',
      'Tool boundary',
    ],
    focus:
      'Give agents scoped identities and enforce tool permissions outside the model. Require approval for consequential actions and keep untrusted content separate from instructions.',
    research:
      'Study how permission design, prompt-injection resistance and reviewable audit records affect the safe use of tool-enabled assistants.',
    steps: [
      [
        'Identify the agent',
        'A representative assistant requests access to a restricted workflow. Resolve its service identity and granted scope.',
        'Identity, caller, requested resource and policy version.',
      ],
      [
        'Assess the action',
        'A policy layer checks scope and whether the request requires human approval.',
        'Authorization decision and documented approval state.',
      ],
      [
        'Record the outcome',
        'The tool returns an outcome that can be reconciled with the decision and reviewed.',
        'Correlated audit event with redacted context and retention limits.',
      ],
    ],
  },
  '/ventures/montevia': {
    kicker: 'Development-stage venture concept',
    headline: 'Design security into financial infrastructure.',
    theme: 'finance',
    diagram: [
      'Identity assurance',
      'Transaction intelligence',
      'Financial firewall',
      'Protected balances',
    ],
    focus:
      'The proposed architecture separates transaction requests, identity checks, policy assessment and ledger boundaries. Protected balances and financial firewall controls are development concepts.',
    research:
      'Evaluate policy correctness, false-positive rates, cryptographic agility and auditability in a simulated environment before any operational or regulatory review.',
    steps: [
      [
        'Receive a simulated instruction',
        'Evaluate the actor, consent boundary and transaction context before assessing a hypothetical transfer.',
        'Scenario identity and proposed risk inputs.',
      ],
      [
        'Evaluate the financial firewall',
        'Potential controls include allowlists, unusual-behavior checks and staged approval thresholds.',
        'Decision rationale and approval state for the hypothetical transaction.',
      ],
      [
        'Preserve ledger boundaries',
        'The proposed design validates authorization before updating balances and keeps a reviewable record.',
        'A simulated ledger event and cryptographic verification requirements.',
      ],
    ],
  },
};
