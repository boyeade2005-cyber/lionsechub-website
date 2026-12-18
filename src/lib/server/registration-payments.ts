import { createHash, randomUUID } from 'node:crypto';
import { HttpError } from './validation.js';
import type { Environment } from './providers.js';

export interface BankTransferDetails {
  bank: string;
  accountName: string;
  accountNumber: string;
  currency: 'NGN';
}

/** Bank details are deliberately absent from source and returned only when
 * the founder has enabled the protected checkout configuration. */
export function bankTransferConfiguration(
  env: Environment,
): BankTransferDetails | undefined {
  if (
    env.BANK_TRANSFER_ENABLED !== 'true' ||
    env.BANK_TRANSFER_BANK !== 'OPay' ||
    env.BANK_TRANSFER_CURRENCY !== 'NGN' ||
    !env.BANK_TRANSFER_ACCOUNT_NAME ||
    !env.BANK_TRANSFER_ACCOUNT_NUMBER ||
    !/^\d{10,34}$/.test(env.BANK_TRANSFER_ACCOUNT_NUMBER)
  )
    return undefined;
  return {
    bank: env.BANK_TRANSFER_BANK,
    accountName: env.BANK_TRANSFER_ACCOUNT_NAME,
    accountNumber: env.BANK_TRANSFER_ACCOUNT_NUMBER,
    currency: 'NGN',
  };
}

export function receiptStorageConfigured(env: Environment) {
  return Boolean(
    env.SUPABASE_URL?.startsWith('https://') &&
      env.SUPABASE_SERVICE_ROLE_KEY &&
      env.SUPABASE_STORAGE_BUCKET &&
      env.SUPABASE_STORAGE_PRIVATE === 'true' &&
      env.MALWARE_SCANNER_URL?.startsWith('https://'),
  );
}

export function parseNairaAmount(value: unknown) {
  if (typeof value !== 'string' || !/^\d{1,12}(?:\.\d{1,2})?$/.test(value.trim()))
    throw new HttpError(422, 'invalid_transfer_amount');
  const amount = Math.round(Number(value) * 100);
  if (!Number.isSafeInteger(amount) || amount <= 0)
    throw new HttpError(422, 'invalid_transfer_amount');
  return amount;
}

function receiptExtension(type: string) {
  return type === 'image/jpeg' ? 'jpg' : type === 'image/png' ? 'png' : 'pdf';
}

function validSignature(type: string, bytes: Uint8Array) {
  if (type === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === 'image/png')
    return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every(
      (value, index) => bytes[index] === value,
    );
  return Buffer.from(bytes.slice(0, 5)).toString('ascii') === '%PDF-';
}

export async function validateAndUploadReceipt(
  file: File,
  registrationReference: string,
  env: Environment,
  request: typeof fetch = fetch,
) {
  if (!receiptStorageConfigured(env))
    throw new HttpError(503, 'receipt_storage_unavailable');
  if (!['image/jpeg', 'image/png', 'application/pdf'].includes(file.type))
    throw new HttpError(422, 'invalid_receipt_type');
  if (file.size <= 0 || file.size > 5 * 1024 * 1024)
    throw new HttpError(413, 'receipt_too_large');
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!validSignature(file.type, bytes))
    throw new HttpError(422, 'invalid_receipt_signature');
  const digest = createHash('sha256').update(bytes).digest('hex');
  const scan = await request(env.MALWARE_SCANNER_URL!, {
    method: 'POST',
    headers: { 'Content-Type': file.type, 'X-Receipt-SHA256': digest },
    body: bytes,
    signal: AbortSignal.timeout(15000),
  });
  const scanResult = (await scan.json().catch(() => ({}))) as { clean?: boolean };
  if (!scan.ok || scanResult.clean !== true)
    throw new HttpError(422, 'receipt_scan_failed');
  const objectPath = [
    'private',
    'registrations',
    registrationReference,
    randomUUID() + '.' + receiptExtension(file.type),
  ].join('/');
  const encodedPath = objectPath.split('/').map(encodeURIComponent).join('/');
  const upload = await request(
    `${env.SUPABASE_URL}/storage/v1/object/${encodeURIComponent(env.SUPABASE_STORAGE_BUCKET!)}/${encodedPath}`,
    {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
        apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
        'Content-Type': file.type,
        'x-upsert': 'false',
      },
      body: bytes,
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!upload.ok) throw new HttpError(503, 'receipt_storage_unavailable');
  return { objectPath, digest, contentType: file.type, size: file.size };
}

export async function deletePrivateReceipt(
  objectPath: string,
  env: Environment,
  request: typeof fetch = fetch,
) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.SUPABASE_STORAGE_BUCKET)
    return;
  const encodedPath = objectPath.split('/').map(encodeURIComponent).join('/');
  await request(
    `${env.SUPABASE_URL}/storage/v1/object/${encodeURIComponent(env.SUPABASE_STORAGE_BUCKET)}/${encodedPath}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      },
      signal: AbortSignal.timeout(10000),
    },
  );
}
