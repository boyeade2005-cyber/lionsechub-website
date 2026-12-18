begin;

create table public.lionsec_registrations (
  idempotency_key uuid primary key,
  fingerprint text not null,
  reference text unique not null,
  campaign text not null check (campaign = 'january-2027'),
  programme text not null,
  country char(2) not null,
  encrypted_payload text not null,
  tuition_minor bigint not null check (tuition_minor > 0),
  currency text not null check (currency = 'NGN'),
  state text not null default 'submitted' check (state in ('submitted','confirmed','rejected','refunded','partially_paid')),
  email_status text not null default 'pending' check (email_status in ('pending','sent')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table public.lionsec_registration_invoices (
  reference text primary key,
  registration_reference text not null unique references public.lionsec_registrations(reference),
  amount bigint not null check (amount > 0),
  currency text not null check (currency = 'NGN'),
  state text not null default 'draft' check (state in ('draft','approved','partially_paid','paid','rejected','refunded')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table public.lionsec_payment_submissions (
  reference text primary key,
  registration_reference text not null references public.lionsec_registrations(reference),
  invoice_reference text not null references public.lionsec_registration_invoices(reference),
  transaction_reference text not null,
  amount bigint not null check (amount > 0),
  currency text not null check (currency = 'NGN'),
  receipt_object_path text not null,
  receipt_sha256 text not null,
  receipt_content_type text not null check (receipt_content_type in ('image/jpeg','image/png','application/pdf')),
  receipt_size integer not null check (receipt_size > 0 and receipt_size <= 5242880),
  state text not null default 'submitted' check (state in ('submitted','confirmed','rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by text,
  unique (registration_reference, transaction_reference)
);

create index lionsec_registrations_campaign_idx on public.lionsec_registrations(campaign, state, created_at desc);
create index lionsec_payment_submissions_state_idx on public.lionsec_payment_submissions(state, created_at desc);

alter table public.lionsec_registrations enable row level security;
alter table public.lionsec_registration_invoices enable row level security;
alter table public.lionsec_payment_submissions enable row level security;
revoke all on public.lionsec_registrations, public.lionsec_registration_invoices, public.lionsec_payment_submissions from public, anon, authenticated;
grant all on public.lionsec_registrations, public.lionsec_registration_invoices, public.lionsec_payment_submissions to service_role;

create function public.record_registration(
  p_key uuid,
  p_fingerprint text,
  p_reference text,
  p_invoice_reference text,
  p_campaign text,
  p_programme text,
  p_country text,
  p_payload text,
  p_tuition bigint,
  p_retention_days integer
) returns jsonb
language plpgsql security definer set search_path='' as $$
declare saved public.lionsec_registrations;
begin
  if p_retention_days < 1 or p_retention_days > 90 then raise exception 'invalid retention'; end if;
  insert into public.lionsec_registrations(idempotency_key, fingerprint, reference, campaign, programme, country, encrypted_payload, tuition_minor, currency, expires_at)
  values(p_key, p_fingerprint, p_reference, p_campaign, p_programme, p_country, p_payload, p_tuition, 'NGN', now() + make_interval(days => p_retention_days))
  on conflict(idempotency_key) do nothing;
  select * into saved from public.lionsec_registrations where idempotency_key = p_key for update;
  if saved.fingerprint <> p_fingerprint then raise sqlstate '23505' using message = 'idempotency conflict'; end if;
  insert into public.lionsec_registration_invoices(reference, registration_reference, amount, currency, state, expires_at)
  values(p_invoice_reference, saved.reference, saved.tuition_minor, 'NGN', 'approved', now() + interval '30 days')
  on conflict(registration_reference) do nothing;
  if saved.reference = p_reference then insert into public.lionsec_audit(reference, event) values(saved.reference, 'registration_stored'); end if;
  return jsonb_build_object('reference', saved.reference, 'invoice_reference', (select reference from public.lionsec_registration_invoices where registration_reference = saved.reference), 'email_status', saved.email_status);
end $$;

create function public.registration_checkout(p_registration_reference text) returns jsonb
language sql security definer set search_path='' as $$
  select jsonb_build_object('registrationReference', r.reference, 'invoiceReference', i.reference, 'amount', i.amount, 'currency', i.currency, 'state', i.state)
  from public.lionsec_registrations r join public.lionsec_registration_invoices i on i.registration_reference = r.reference
  where r.reference = p_registration_reference and i.state = 'approved' and i.expires_at > now();
$$;

create function public.record_payment_submission(
  p_reference text,
  p_registration_reference text,
  p_invoice_reference text,
  p_transaction_reference text,
  p_amount bigint,
  p_currency text,
  p_receipt_object_path text,
  p_receipt_sha256 text,
  p_receipt_content_type text,
  p_receipt_size integer
) returns jsonb
language plpgsql security definer set search_path='' as $$
declare saved public.lionsec_payment_submissions;
begin
  if not exists (select 1 from public.lionsec_registration_invoices where reference = p_invoice_reference and registration_reference = p_registration_reference and state = 'approved' and expires_at > now()) then raise exception 'invoice_not_approved'; end if;
  insert into public.lionsec_payment_submissions(reference, registration_reference, invoice_reference, transaction_reference, amount, currency, receipt_object_path, receipt_sha256, receipt_content_type, receipt_size)
  values(p_reference, p_registration_reference, p_invoice_reference, p_transaction_reference, p_amount, p_currency, p_receipt_object_path, p_receipt_sha256, p_receipt_content_type, p_receipt_size)
  returning * into saved;
  insert into public.lionsec_audit(reference, event) values(saved.registration_reference, 'payment_submitted');
  return jsonb_build_object('reference', saved.reference, 'state', saved.state);
end $$;

create function public.confirm_bank_payment(p_payment_reference text, p_actor text, p_amount bigint) returns boolean
language plpgsql security definer set search_path='' as $$
declare payment public.lionsec_payment_submissions; invoice public.lionsec_registration_invoices;
begin
  select * into payment from public.lionsec_payment_submissions where reference = p_payment_reference for update;
  if not found or payment.state <> 'submitted' or payment.amount <> p_amount then return false; end if;
  select * into invoice from public.lionsec_registration_invoices where reference = payment.invoice_reference for update;
  if not found or invoice.state in ('paid','refunded') then return false; end if;
  update public.lionsec_payment_submissions set state = 'confirmed', reviewed_at = now(), reviewed_by = p_actor where reference = payment.reference;
  update public.lionsec_registration_invoices set state = case when payment.amount >= invoice.amount then 'paid' else 'partially_paid' end, updated_at = now() where reference = invoice.reference;
  update public.lionsec_registrations set state = case when payment.amount >= invoice.amount then 'confirmed' else 'partially_paid' end, updated_at = now() where reference = payment.registration_reference;
  insert into public.lionsec_audit(reference, event) values(payment.registration_reference, 'bank_payment_confirmed');
  return true;
end $$;

create function public.set_registration_email_status(p_reference text, p_status text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
  update public.lionsec_registrations set email_status = p_status, updated_at = now() where reference = p_reference;
  return found;
end $$;

revoke all on function public.record_registration(uuid,text,text,text,text,text,text,text,bigint,integer), public.registration_checkout(text), public.record_payment_submission(text,text,text,text,bigint,text,text,text,text,integer), public.confirm_bank_payment(text,text,bigint), public.set_registration_email_status(text,text) from public, anon, authenticated;
grant execute on function public.record_registration(uuid,text,text,text,text,text,text,text,bigint,integer), public.registration_checkout(text), public.record_payment_submission(text,text,text,text,bigint,text,text,text,text,integer), public.confirm_bank_payment(text,text,bigint), public.set_registration_email_status(text,text) to service_role;
commit;
