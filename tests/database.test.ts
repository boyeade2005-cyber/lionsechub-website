import { beforeAll, afterAll, it, expect } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
const db = new PGlite();
beforeAll(async () => {
  await db.exec(
    'create role anon;create role authenticated;create role service_role bypassrls;',
  );
  await db.exec(
    readFileSync(
      'supabase/migrations/202612150001_secure_applications.sql',
      'utf8',
    ),
  );
  await db.exec(
    readFileSync(
      'supabase/migrations/202612160001_institutional_platform.sql',
      'utf8',
    ),
  );
  await db.exec(
    readFileSync(
      'supabase/migrations/202612180001_january_registrations_finance.sql',
      'utf8',
    ),
  );
}, 30000);
afterAll(async () => db.close());
it('denies browser roles table and RPC access', async () => {
  const result = await db.query<{ allowed: boolean }>(
    "select has_table_privilege('anon','public.lionsec_submissions','select') or has_function_privilege('authenticated','public.record_submission(uuid,text,text,text,text,text,text,bigint,integer)','execute') as allowed",
  );
  expect(result.rows[0].allowed).toBe(false);
  const rls = await db.query<{ relrowsecurity: boolean }>(
    "select relrowsecurity from pg_class where relname='lionsec_submissions'",
  );
  expect(rls.rows[0].relrowsecurity).toBe(true);
});
it('rate limit is atomic and blocks over the limit', async () => {
  const responses = await Promise.all(
    Array.from({ length: 7 }, () =>
      db.query<{ allowed: boolean }>(
        "select public.consume_rate_limit('test',5,900) as allowed",
      ),
    ),
  );
  expect(responses.filter((r) => r.rows[0].allowed)).toHaveLength(5);
});
it('stores once per idempotency key and rejects different payload fingerprints', async () => {
  const args = [
    '12345678-1234-1234-1234-123456789abc',
    'hash1',
    'LSH-TEST',
    'admission',
    'python-for-cybersecurity-automation',
    'NG',
    'encrypted-test',
    40000000,
    90,
  ];
  const sql =
    'select public.record_submission($1,$2,$3,$4,$5,$6,$7,$8,$9) as result';
  await db.query(sql, args);
  await db.query(sql, args);
  expect(
    (
      await db.query<{ count: number }>(
        'select count(*)::int as count from public.lionsec_submissions',
      )
    ).rows[0].count,
  ).toBe(1);
  await expect(
    db.query(
      sql,
      args.map((v, i) => (i === 1 ? 'hash2' : v)),
    ),
  ).rejects.toThrow();
});
it('settles approved invoices once and rejects mismatches', async () => {
  await db.exec(
    "insert into public.lionsec_invoices values('invoice-test','LSH-TEST',40000000,'NGN',true,false,null,now()+interval '1 day')",
  );
  await expect(
    db.query("select public.settle_invoice('invoice-test','tx1',1,'NGN')"),
  ).rejects.toThrow();
  await db.query(
    "select public.settle_invoice('invoice-test','tx1',40000000,'NGN')",
  );
  await db.query(
    "select public.settle_invoice('invoice-test','tx1',40000000,'NGN')",
  );
  expect(
    (
      await db.query<{ count: number }>(
        "select count(*)::int as count from public.lionsec_audit where event='verified_payment'",
      )
    ).rows[0].count,
  ).toBe(1);
});

it('keeps institutional tables service-role-only and row-level protected', async () => {
  const result = await db.query<{ allowed: boolean }>(
    "select has_table_privilege('anon','public.command_vacancies','select') or has_table_privilege('authenticated','public.atlas_vulnerabilities','select') as allowed",
  );
  expect(result.rows[0].allowed).toBe(false);
  const rls = await db.query<{ relrowsecurity: boolean }>(
    "select relrowsecurity from pg_class where relname='command_vacancies'",
  );
  expect(rls.rows[0].relrowsecurity).toBe(true);
});

it('keeps campaign registrations and receipts private and confirms bank credit once', async () => {
  const result = await db.query<{ allowed: boolean }>(
    "select has_table_privilege('anon','public.lionsec_registrations','select') or has_table_privilege('authenticated','public.lionsec_payment_submissions','select') as allowed",
  );
  expect(result.rows[0].allowed).toBe(false);
  const registration = await db.query<{ result: { reference: string; invoice_reference: string } }>(
    "select public.record_registration($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) as result",
    [
      '22345678-1234-1234-1234-123456789abc',
      'registration-hash',
      'LSH-REG-TEST0001',
      'LSH-INV-TEST0001',
      'january-2027',
      'python-for-cybersecurity-automation',
      'NG',
      'encrypted-registration',
      40000000,
      90,
    ],
  );
  expect(registration.rows[0].result.invoice_reference).toBe('LSH-INV-TEST0001');
  await db.query("update public.lionsec_registration_invoices set state='approved' where reference='LSH-INV-TEST0001'");
  await db.query(
    "select public.record_payment_submission($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
    ['LSH-PAY-TEST0001', 'LSH-REG-TEST0001', 'LSH-INV-TEST0001', 'BANK-REF-1', 40000000, 'NGN', 'private/registrations/LSH-REG-TEST0001/receipt.pdf', 'a'.repeat(64), 'application/pdf', 128],
  );
  await db.query("select public.confirm_bank_payment('LSH-PAY-TEST0001','finance-operator',40000000)");
  await db.query("select public.confirm_bank_payment('LSH-PAY-TEST0001','finance-operator',40000000)");
  const state = await db.query<{ state: string }>("select state from public.lionsec_registrations where reference='LSH-REG-TEST0001'");
  expect(state.rows[0].state).toBe('confirmed');
});
