import type { Programme } from './academy.js';

export interface AcademyProgrammeDetails {
  delivery: string;
  entryRequirements: string;
  curriculumOverview: string;
  facultyContext: string;
}

const facultyContext =
  'Academic oversight: Adeboye Alade, Founder & Curriculum & Training Lead. Education and digital-engagement support: Scott Altiparmak, Information Security & Digital Engagement Lead. Specific cohort instructor assignments are confirmed in the admission offer; these profiles do not imply an unapproved assignment.';

export const programmeDetails: Readonly<Record<string, AcademyProgrammeDetails>> = {
  'cybersecurity-foundations': {
    delivery: 'Remote live instruction, guided laboratories, assessments and a documented capstone.',
    entryRequirements: 'No prior cybersecurity experience is required. Admissions confirms device access, schedule and learning goals.',
    curriculumOverview: 'IT and computing fundamentals, networking, Linux, security fundamentals, guided labs and a capstone portfolio.',
    facultyContext,
  },
  'cybersecurity-technical-fast-track': {
    delivery: 'Accelerated remote live instruction with guided labs, assessment gates and a practical capstone.',
    entryRequirements: 'Prior IT, networking and Linux knowledge is verified through the admissions skills assessment.',
    curriculumOverview: 'Accelerated security fundamentals, network defence, Linux administration, monitoring, guided labs and a capstone.',
    facultyContext,
  },
  'soc-analyst-security-operations': {
    delivery: 'Remote live instruction with SIEM exercises, alert-triage practice and evidence-led reporting.',
    entryRequirements: 'Basic computer and networking literacy is recommended; admissions confirms readiness and cohort fit.',
    curriculumOverview: 'SOC workflows, log sources, SIEM foundations, alert triage, escalation, detection rules and incident documentation.',
    facultyContext,
  },
  'ethical-hacking-penetration-testing': {
    delivery: 'Remote live instruction and authorised lab work with reporting and remediation-retest practice.',
    entryRequirements: 'Foundational networking and operating-system knowledge is recommended; all testing remains within authorised labs.',
    curriculumOverview: 'Scoping, reconnaissance, enumeration, vulnerability identification, controlled exploitation, evidence capture and professional reporting.',
    facultyContext,
  },
  'digital-forensics-incident-response': {
    delivery: 'Remote live instruction, controlled evidence-handling exercises and incident case-file production.',
    entryRequirements: 'Basic systems and security literacy is recommended; admissions confirms the learner’s starting point.',
    curriculumOverview: 'Evidence preservation, acquisition, timeline reconstruction, forensic analysis, incident reporting and recovery coordination.',
    facultyContext,
  },
  'cloud-security-engineering-aws-azure': {
    delivery: 'Remote live instruction with cloud configuration reviews, identity exercises and hardening playbooks.',
    entryRequirements: 'Basic networking and cloud familiarity is recommended; admissions confirms the learner’s technical baseline.',
    curriculumOverview: 'IAM, logging, misconfiguration prevention, secure cloud architecture and repeatable hardening workflows.',
    facultyContext,
  },
  'devsecops-secure-ci-cd-pipelines': {
    delivery: 'Remote live instruction with secure pipeline exercises, code review and deployment evidence.',
    entryRequirements: 'Basic software-development or scripting experience is recommended; admissions confirms practical readiness.',
    curriculumOverview: 'Pipeline security, secrets handling, SAST/DAST workflow, dependency controls and secure deployment practice.',
    facultyContext,
  },
  'python-for-cybersecurity-automation': {
    delivery: 'Eight-week remote live instruction with guided scripting laboratories, reviews and portfolio evidence.',
    entryRequirements: 'No advanced programming background is required; admissions confirms computer access and learning goals.',
    curriculumOverview: 'Python foundations for security tooling, safe file and log handling, repeatable automation patterns, testing and a practical portfolio project.',
    facultyContext,
  },
};

export function detailsFor(programme: Programme): AcademyProgrammeDetails {
  return (
    programmeDetails[programme.id] ?? {
      delivery: 'Delivery format and cohort schedule are confirmed when the programme opens for registration.',
      entryRequirements: 'Entry requirements are confirmed during registration of interest and admissions review.',
      curriculumOverview: programme.description,
      facultyContext,
    }
  );
}
