begin;
create table public.lionsec_submissions (
 idempotency_key uuid primary key,
 fingerprint text not null,
 reference text unique not null,
 kind text not null check (kind in ('admission','investor','enterprise')),
 programme text, country char(2) not null,
 encrypted_payload text not null,
 tuition_minor bigint check (tuition_minor>0),
 state text not null default 'pending_review' check(state in ('pending_review','approved','declined','withdrawn')),
 email_status text not null default 'pending' check(email_status in ('pending','sent')),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null
);
create table public.lionsec_audit (
 id bigint generated always as identity primary key,
 reference text not null, event text not null,
 created_at timestamptz not null default now()
);
create table public.lionsec_rate_limits (key text primary key, count integer not null, expires_at timestamptz not null);
create table public.lionsec_invoices (
 reference text primary key, submission_reference text not null references public.lionsec_submissions(reference),
 amount bigint not null check(amount>0), currency text not null check(currency='NGN'),
 approved boolean not null default false, paid boolean not null default false, transaction_id text unique,
 expires_at timestamptz not null
);
alter table public.lionsec_submissions enable row level security;
alter table public.lionsec_audit enable row level security;
alter table public.lionsec_rate_limits enable row level security;
alter table public.lionsec_invoices enable row level security;
revoke all on public.lionsec_submissions,public.lionsec_audit,public.lionsec_rate_limits,public.lionsec_invoices from public,anon,authenticated;
-- No browser role receives table policies or grants. Access uses a server-only service role.
grant all on public.lionsec_submissions,public.lionsec_audit,public.lionsec_rate_limits,public.lionsec_invoices to service_role;
grant usage,select on sequence public.lionsec_audit_id_seq to service_role;

create function public.consume_rate_limit(p_key text,p_limit integer,p_window integer) returns boolean
language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 if p_limit<1 or p_limit>100 or p_window<1 or p_window>86400 then raise exception 'invalid limit'; end if;
 insert into public.lionsec_rate_limits as r(key,count,expires_at) values(p_key,1,now()+make_interval(secs=>p_window))
 on conflict(key) do update set count=case when r.expires_at<=now() then 1 else r.count+1 end,
 expires_at=case when r.expires_at<=now() then now()+make_interval(secs=>p_window) else r.expires_at end returning count into n;
 return n<=p_limit;
end $$;

create function public.record_submission(p_key uuid,p_fingerprint text,p_reference text,p_kind text,p_programme text,p_country text,p_payload text,p_tuition bigint,p_retention_days integer) returns jsonb
language plpgsql security definer set search_path='' as $$
declare saved public.lionsec_submissions;
begin
 if p_retention_days<1 or p_retention_days>90 then raise exception 'invalid retention';end if;
 insert into public.lionsec_submissions(idempotency_key,fingerprint,reference,kind,programme,country,encrypted_payload,tuition_minor,expires_at)
 values(p_key,p_fingerprint,p_reference,p_kind,p_programme,p_country,p_payload,p_tuition,now()+make_interval(days=>p_retention_days))
 on conflict(idempotency_key) do nothing;
 select * into saved from public.lionsec_submissions where idempotency_key=p_key for update;
 if saved.fingerprint<>p_fingerprint then raise sqlstate '23505' using message='idempotency conflict';end if;
 if saved.reference=p_reference then insert into public.lionsec_audit(reference,event) values(saved.reference,'submission_stored');end if;
 return jsonb_build_object('reference',saved.reference,'email_status',saved.email_status);
end $$;

create function public.set_email_status(p_reference text,p_status text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 update public.lionsec_submissions set email_status=p_status where reference=p_reference;
 insert into public.lionsec_audit(reference,event) values(p_reference,'email_'||p_status);
 return found;
end $$;

create function public.approved_invoice(p_reference text) returns jsonb
language sql security definer set search_path='' as $$
 select jsonb_build_object('amount',amount,'currency',currency) from public.lionsec_invoices
 where reference=p_reference and approved and expires_at>now();
$$;
create function public.settle_invoice(p_reference text,p_transaction text,p_amount bigint,p_currency text) returns boolean
language plpgsql security definer set search_path='' as $$
declare invoice public.lionsec_invoices;
begin
 select * into invoice from public.lionsec_invoices where reference=p_reference for update;
 if not found or not invoice.approved or invoice.amount<>p_amount or invoice.currency<>p_currency then raise exception 'invoice mismatch';end if;
 if invoice.paid then return invoice.transaction_id=p_transaction;end if;
 update public.lionsec_invoices set paid=true,transaction_id=p_transaction where reference=p_reference;
 insert into public.lionsec_audit(reference,event)values(p_reference,'verified_payment');
 return true;
end $$;
create function public.purge_expired_enquiries() returns integer
language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 delete from public.lionsec_rate_limits where expires_at<now()-interval '1 day';
 delete from public.lionsec_submissions s where s.expires_at<now() and s.state in ('pending_review','declined','withdrawn')
 and not exists(select 1 from public.lionsec_invoices i where i.submission_reference=s.reference);
 get diagnostics n=row_count;
 delete from public.lionsec_audit where created_at<now()-interval '180 days';
 return n;
end $$;
revoke all on function public.consume_rate_limit(text,integer,integer),public.record_submission(uuid,text,text,text,text,text,text,bigint,integer),public.set_email_status(text,text),public.approved_invoice(text),public.settle_invoice(text,text,bigint,text),public.purge_expired_enquiries() from public,anon,authenticated;
grant execute on function public.consume_rate_limit(text,integer,integer),public.record_submission(uuid,text,text,text,text,text,text,bigint,integer),public.set_email_status(text,text),public.approved_invoice(text),public.settle_invoice(text,text,bigint,text),public.purge_expired_enquiries() to service_role;
commit;
