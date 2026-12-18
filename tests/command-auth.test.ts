import { describe, expect, it } from 'vitest';
import { createCommandSession, verifyCommandSession, authorizeCommand } from '../src/lib/server/command-auth';
import { HttpError } from '../src/lib/server/validation';

const secret = 'x'.repeat(48);
const env = { COMMAND_SESSION_SECRET: secret };

describe('Command authorization boundary', () => {
  it('rejects missing and malformed sessions', () => {
    expect(() => verifyCommandSession(new Request('https://local/api/command/status'), env)).toThrow(HttpError);
    const request = new Request('https://local/api/command/status', { headers: { Authorization: 'Bearer bad.token' } });
    expect(() => verifyCommandSession(request, env)).toThrow('command_auth_invalid');
  });

  it('requires MFA and expiry', () => {
    const token = createCommandSession({ sub: 'operator-1', role: 'analyst', csrf: 'c'.repeat(24), ttlSeconds: -1 }, secret);
    expect(() => verifyCommandSession(new Request('https://local', { headers: { Authorization: `Bearer ${token}` } }), env)).toThrow('command_auth_invalid');
  });

  it('enforces least privilege and CSRF for mutations', () => {
    const token = createCommandSession({ sub: 'operator-1', role: 'analyst', csrf: 'c'.repeat(24) }, secret);
    const request = new Request('https://local', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
    const session = verifyCommandSession(request, env);
    expect(() => authorizeCommand(session, 'manage_recruitment')).toThrow('command_forbidden');
    expect(() => authorizeCommand(session, 'manage_incidents', request)).toThrow('command_csrf_required');
    const safe = new Request('https://local', { method: 'POST', headers: { 'X-CSRF-Token': session.csrf } });
    expect(authorizeCommand(session, 'manage_incidents', safe)).toBe(true);
  });
});

