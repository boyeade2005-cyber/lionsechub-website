import records from './programmes.json' with {type:'json'};
export const categories = [
  'Cybersecurity',
  'AI & AI Security',
  'Cloud & Infrastructure Security',
  'Cryptography & Quantum-Safe Security',
  'Governance, Risk & Privacy',
  'Programming & Secure Engineering',
] as const;
export type Availability = 'available' | 'upcoming' | 'research';
export interface Programme {
  id: string;
  title: string;
  description: string;
  category: number;
  weeks: number;
  baseMinor: number;
  status: Availability;
}
export const programmes: readonly Programme[] = records.map((record) => {
  const { status } = record;
  if (status !== 'available' && status !== 'upcoming' && status !== 'research')
    throw Error('Invalid status');
  return { ...record, status };
});
export const plans = {
  'cybersecurity-foundations': {
    'Two-part': [
      { week: 0, amount: 21000000 },
      { week: 9, amount: 14000000 },
    ],
    Monthly: [
      { week: 0, amount: 15000000 },
      ...[4, 8, 12, 16].map((week) => ({ week, amount: 5000000 })),
    ],
  },
  'cybersecurity-technical-fast-track': {
    'Two-part': [
      { week: 0, amount: 15000000 },
      { week: 6, amount: 10000000 },
    ],
    Monthly: [
      { week: 0, amount: 10000000 },
      ...[4, 8, 12].map((week) => ({ week, amount: 5000000 })),
    ],
  },
} as const;
