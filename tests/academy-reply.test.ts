import { describe, expect, it } from 'vitest';
import { programmes } from '../src/data/academy';
import { academyReply } from '../src/lib/server/academy-reply';

function registration(programme: string) {
  return {
    kind: 'registration' as const,
    campaign: 'january-2027' as const,
    name: 'Ada Applicant',
    email: 'ada@example.test',
    whatsapp: '+234 800 000 0000',
    country: 'NG',
    language: 'en' as const,
    programme,
    plan: 'Full payment',
    message: '',
    consent: true as const,
  };
}

describe('Academy email replies', () => {
  it('personalises the student reply and uses the configured public origin', () => {
    const reply = academyReply(
      registration('python-for-cybersecurity-automation'),
      'LSH-REG-TEST',
      'LSH-INV-TEST',
      { origin: 'https://example.test', replyTo: 'academy@example.test' },
    );

    expect(reply.subject).toContain('Python for Cybersecurity');
    expect(reply.text).toContain('Ada');
    expect(reply.text).toContain('LSH-REG-TEST');
    expect(reply.text).toContain('LSH-INV-TEST');
    expect(reply.html).toContain('https://example.test/academy/programmes/python-for-cybersecurity-automation');
    expect(reply.html).toContain('academy@example.test');
    expect(reply.html).toContain('Curriculum preview');
    expect(reply.html).toContain('Practical exercise');
    expect(reply.reply_to).toBe('academy@example.test');
  });

  it('escapes applicant names in the HTML email', () => {
    const reply = academyReply(
      { ...registration('cybersecurity-foundations'), name: '<Ada>' },
      'LSH-REG-ESCAPE',
    );

    expect(reply.html).toContain('&lt;Ada&gt;');
    expect(reply.html).not.toContain('<strong><Ada>');
  });

  it('generates a differentiated reply for every catalogue programme', () => {
    const subjects = new Set(
      programmes.map((programme) => academyReply(registration(programme.id), 'LSH-REG-ALL').subject),
    );

    expect(subjects.size).toBe(programmes.length);
    expect(programmes.length).toBe(53);
  });

  it('rejects an unknown programme instead of sending unrelated curriculum', () => {
    expect(() => academyReply(registration('not-a-real-programme'), 'LSH-REG-BAD')).toThrow(
      'Unknown Academy programme',
    );
  });
});

