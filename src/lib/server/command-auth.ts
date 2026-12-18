import { createHmac, timingSafeEqual } from 'node:crypto';
import { HttpError } from './validation.js';
import type { Environment } from './providers.js';

export const commandRoles = [
  'founder',
  'administrator',
  'instructor',
  'researcher',
  'analyst',
  'recruiter',
  'finance',
] as const;
export type CommandRole = (typeof commandRoles)[number];
export type CommandCapability =
  | 'read_dashboard'
  | 'manage_academy'
  | 'manage_recruitment'
  | 'manage_personnel'
  | 'manage_research'
  | 'manage_intelligence'
  | 'manage_incidents'
  | 'manage_finance'
  | 'manage_partnerships'
  | 'read_audit';

const roleCapabilities: Record<CommandRole, readonly CommandCapability[]> = {
  founder: [
    'read_dashboard',
    'manage_academy',
    'manage_recruitment',
    'manage_personnel',
    'manage_research',
    'manage_intelligence',
    'manage_incidents',
    'manage_finance',
    'manage_partnerships',
    'read_audit',
  ],
  administrator: [
    'read_dashboard',
    'manage_academy',
    'manage_recruitment',
    'manage_personnel',
    'manage_research',
    'manage_intelligence',
    'manage_incidents',
    'manage_partnerships',
    'read_audit',
  ],
  instructor: ['read_dashboard', 'manage_academy'],
  researcher: ['read_dashboard', 'manage_research'],
  analyst: ['read_dashboard', 'manage_intelligence', 'manage_incidents'],
  recruiter: ['read_dashboard', 'manage_recruitment', 'manage_personnel'],
  finance: ['read_dashboard', 'manage_finance'],
};

export interface CommandSession {
  sub: string;
  role: CommandRole;
  mfa: true;
  iat: number;
  exp: number;
  csrf: string;
}

function encoded(value: string) {
  return Buffer.from(value).toString('base64url');
}

function signature(body: string, secret: string) {
  return createHmac('sha256', secret).update(body).digest('base64url');
}

export function createCommandSession(
  input: Omit<CommandSession, 'iat' | 'exp' | 'mfa'> & { ttlSeconds?: number },
  secret: string,
  now = Date.now(),
) {
  if (!secret || secret.length < 32) throw new Error('command_secret_required');
  const payload: CommandSession = {
    sub: input.sub,
    role: input.role,
    mfa: true,
    iat: Math.floor(now / 1000),
    exp: Math.floor(now / 1000) + (input.ttlSeconds ?? 900),
    csrf: input.csrf,
  };
  const body = encoded(JSON.stringify(payload));
  return `${body}.${signature(body, secret)}`;
}

function isRole(value: unknown): value is CommandRole {
  return typeof value === 'string' && (commandRoles as readonly string[]).includes(value);
}

export function verifyCommandSession(
  request: Request,
  env: Environment,
  now = Date.now(),
): CommandSession {
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  const secret = env.COMMAND_SESSION_SECRET;
  if (!token || !secret) throw new HttpError(401, 'command_auth_required');
  const [body, provided] = token.split('.');
  if (!body || !provided) throw new HttpError(401, 'command_auth_invalid');
  const expected = signature(body, secret);
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b))
    throw new HttpError(401, 'command_auth_invalid');
  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    throw new HttpError(401, 'command_auth_invalid');
  }
  const value = payload as Partial<CommandSession>;
  if (
    typeof value.sub !== 'string' ||
    !isRole(value.role) ||
    value.mfa !== true ||
    typeof value.exp !== 'number' ||
    typeof value.iat !== 'number' ||
    typeof value.csrf !== 'string' ||
    value.csrf.length < 16 ||
    value.exp <= Math.floor(now / 1000) ||
    value.iat > Math.floor(now / 1000) + 60
  )
    throw new HttpError(401, 'command_auth_invalid');
  return value as CommandSession;
}

export function authorizeCommand(
  session: CommandSession,
  capability: CommandCapability,
  request?: Request,
) {
  if (!roleCapabilities[session.role].includes(capability))
    throw new HttpError(403, 'command_forbidden');
  if (request && request.method !== 'GET' && request.method !== 'HEAD') {
    if (request.headers.get('x-csrf-token') !== session.csrf)
      throw new HttpError(403, 'command_csrf_required');
  }
  return true;
}

export function commandCapabilities(role: CommandRole) {
  return [...roleCapabilities[role]];
}

