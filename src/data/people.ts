export interface Person {
  id: string;
  name: string;
  title: string;
  biography: string;
  portrait: string;
  portraitOptional?: boolean;
  permissions: {
    identity: boolean;
    portrait: boolean;
    biography: boolean;
    title: boolean;
  };
}
export function canPublish(person: Person) {
  return (
    person.permissions.identity &&
    person.permissions.biography &&
    person.permissions.title &&
    !!person.biography &&
    (person.portrait
      ? person.permissions.portrait
      : person.portraitOptional === true)
  );
}
export const founder: Person = {
  id: 'adeboye-alade',
  name: 'Adeboye Alade',
  title: 'Founder & Curriculum & Training Lead',
  biography:
    'Founder and Curriculum & Training Lead. Adeboye combines security operations, secure engineering and applied technology leadership with a practical, evidence-led approach to professional education.',
  portrait: '',
  portraitOptional: true,
  permissions: { identity: true, portrait: false, biography: true, title: true },
};
export const scott: Person = {
  id: 'scott-altiparmak',
  name: 'Scott Altiparmak',
  title: 'Information Security & Digital Engagement Lead',
  biography:
    "Scott contributes to LionSec Hub's cybersecurity education and international digital engagement initiatives. His work focuses on making complex cybersecurity concepts accessible, promoting practical technical development, and helping aspiring professionals navigate the evolving global cybersecurity landscape. Through technical content, community engagement and career-focused education, Scott supports LionSec Hub's mission to develop the next generation of security professionals.",
  portrait: '/assets/scott-altiparmak.jpg',
  permissions: { identity: true, portrait: true, biography: true, title: true },
};
export const faculty: Person[] = [founder, scott];
// Keep this collection for future personnel records awaiting approval.
export const personnelDrafts: Person[] = [];
export const facultyDisciplines = [
  'Cyber Defence',
  'Offensive Security',
  'Quantum Computing & Post-Quantum Cryptography',
  'Artificial Intelligence & Agentic AI Security',
  'Cloud & Infrastructure Security',
  'Programming & Secure Engineering',
  'Financial Security',
  'Governance, Risk & Compliance',
  'Digital Forensics',
  'Critical Infrastructure Protection',
];
