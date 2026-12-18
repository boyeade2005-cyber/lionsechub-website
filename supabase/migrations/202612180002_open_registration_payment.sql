begin;

-- Open-enrolment registrations are accepted for payment review immediately.
-- This approves the invoice workflow only; bank credit confirmation still
-- controls paid state and course access.
create or replace function public.record_registration(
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

revoke all on function public.record_registration(uuid,text,text,text,text,text,text,text,bigint,integer) from public, anon, authenticated;
grant execute on function public.record_registration(uuid,text,text,text,text,text,text,text,bigint,integer) to service_role;

commit;
