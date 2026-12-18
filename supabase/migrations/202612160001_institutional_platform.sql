begin;

-- The Command and Atlas schemas are intentionally service-role-only. Browser clients never receive
-- table grants; the application server must authenticate an operator and enforce role capabilities.
create or replace function public.lionsec_id() returns text
language sql volatile as $$ select 'lsh_' || md5(random()::text || clock_timestamp()::text) $$;

create table if not exists public.command_members (
 id text primary key default public.lionsec_id(), institution_id text not null default 'lionsec-hub',
 subject text not null unique, role text not null check (role in ('founder','administrator','instructor','researcher','analyst','recruiter','finance')),
 mfa_required boolean not null default true, active boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.command_audit_logs (
 id bigint generated always as identity primary key, institution_id text not null default 'lionsec-hub',
 actor_subject text not null, actor_role text not null, action text not null, resource_type text not null,
 resource_id text, metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create table if not exists public.command_vacancies (
 id text primary key default public.lionsec_id(), institution_id text not null default 'lionsec-hub',
 title text not null, discipline text not null default 'cybersecurity', description text not null default '',
 status text not null default 'draft' check (status in ('draft','approved','published','closed')),
 visibility text not null default 'private' check (visibility in ('private','public')),
 closing_at timestamptz, metadata jsonb not null default '{}'::jsonb,
 created_by text not null, updated_by text not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.command_candidates (
 id text primary key default public.lionsec_id(), institution_id text not null default 'lionsec-hub',
 vacancy_id text not null references public.command_vacancies(id), reference text not null unique,
 encrypted_payload text not null, status text not null default 'received' check(status in ('received','shortlisted','interview','offer','rejected','withdrawn')),
 created_by text, updated_by text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.command_faculty (
 id text primary key default public.lionsec_id(), institution_id text not null default 'lionsec-hub',
 person_id text not null, title text, biography text, portrait_path text, status text not null default 'draft' check(status in ('draft','review','approved','published','archived')),
 permissions jsonb not null default '{}'::jsonb, created_by text, updated_by text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.command_research_projects (
 id text primary key default public.lionsec_id(), institution_id text not null default 'lionsec-hub',
 title text not null, slug text not null unique, abstract text not null default '', status text not null default 'draft' check(status in ('draft','review','approved','active','archived')),
 owner_subject text, metadata jsonb not null default '{}'::jsonb, created_by text, updated_by text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.command_publications (
 id text primary key default public.lionsec_id(), institution_id text not null default 'lionsec-hub',
 project_id text references public.command_research_projects(id), title text not null, slug text unique,
 abstract text not null default '', status text not null default 'draft' check(status in ('draft','in_review','approved','published','corrected','retracted')),
 approval_state text not null default 'draft' check(approval_state in ('draft','technical_review','editorial_review','approved','rejected')),
 version integer not null default 1 check(version>0), manuscript_path text, metadata jsonb not null default '{}'::jsonb,
 created_by text, updated_by text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.atlas_sources (
 id text primary key, institution_id text not null default 'lionsec-hub', name text not null, source_url text not null,
 attribution text not null, terms_reviewed boolean not null default false, enabled boolean not null default false,
 last_success_at timestamptz, last_failure_at timestamptz, last_error text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.atlas_vulnerabilities (
 id text primary key default public.lionsec_id(), institution_id text not null default 'lionsec-hub', cve text not null,
 title text not null, source text not null references public.atlas_sources(id), source_url text not null,
 source_published_at timestamptz, retrieved_at timestamptz not null, exploited boolean, cvss numeric check(cvss is null or (cvss>=0 and cvss<=10)),
 epss numeric check(epss is null or (epss>=0 and epss<=1)), sectors jsonb not null default '[]'::jsonb, references_json jsonb not null default '[]'::jsonb,
 assessment text not null default 'source_reported' check(assessment in ('source_reported','lionsec_assessment')),
 created_at timestamptz not null default now(), unique(cve,source)
);
create table if not exists public.atlas_annotations (
 id text primary key default public.lionsec_id(), institution_id text not null default 'lionsec-hub', vulnerability_id text not null references public.atlas_vulnerabilities(id),
 analyst_subject text not null, note text not null, classification text not null default 'internal' check(classification in ('internal','approved_public')),
 created_at timestamptz not null default now()
);
create table if not exists public.command_incidents (
 id text primary key default public.lionsec_id(), institution_id text not null default 'lionsec-hub', reference text not null unique,
 title text not null, severity text not null check(severity in ('low','medium','high','critical')), status text not null default 'intake' check(status in ('intake','assigned','investigating','remediation','closed')),
 summary text not null default '', encrypted_evidence_path text, metadata jsonb not null default '{}'::jsonb,
 created_by text not null, updated_by text not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.command_academy_courses (
 id text primary key default public.lionsec_id(), institution_id text not null default 'lionsec-hub', programme_id text not null unique,
 title text not null, status text not null default 'draft' check(status in ('draft','review','available','upcoming','research','archived')),
 curriculum jsonb not null default '{}'::jsonb, created_by text, updated_by text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.command_academy_cohorts (
 id text primary key default public.lionsec_id(), institution_id text not null default 'lionsec-hub', course_id text not null references public.command_academy_courses(id),
 starts_at timestamptz, capacity integer check(capacity is null or capacity>0), status text not null default 'planned' check(status in ('planned','open','full','closed')),
 metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create table if not exists public.command_academy_enrolments (
 id text primary key default public.lionsec_id(), institution_id text not null default 'lionsec-hub', cohort_id text not null references public.command_academy_cohorts(id),
 application_reference text not null, status text not null default 'pending' check(status in ('pending','admitted','active','completed','withdrawn')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.command_academy_assessments (
 id text primary key default public.lionsec_id(), institution_id text not null default 'lionsec-hub', enrolment_id text not null references public.command_academy_enrolments(id),
 assessment_type text not null, score numeric, outcome text, evidence_path text, recorded_by text not null, created_at timestamptz not null default now()
);
create table if not exists public.command_institutional_enquiries (
 id text primary key default public.lionsec_id(), institution_id text not null default 'lionsec-hub', reference text not null unique,
 kind text not null check(kind in ('enterprise','government','research','partnership','licensing')), encrypted_payload text not null,
 status text not null default 'received' check(status in ('received','qualified','proposal','approved','declined','closed')),
 assigned_to text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.command_technology_records (
 id text primary key default public.lionsec_id(), institution_id text not null default 'lionsec-hub', name text not null,
 category text not null, description text not null default '', relationship_status text not null default 'illustrative' check(relationship_status in ('illustrative','familiarity','verified_partner','verified_client')),
 approval_state text not null default 'draft' check(approval_state in ('draft','approved','published')), metadata jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.command_financial_reports (
 id text primary key default public.lionsec_id(), institution_id text not null default 'lionsec-hub', period_start date not null, period_end date not null,
 encrypted_payload text not null, status text not null default 'draft' check(status in ('draft','review','approved')), created_by text not null, created_at timestamptz not null default now()
);

create index if not exists command_vacancies_status_idx on public.command_vacancies(status, visibility);
create index if not exists command_candidates_vacancy_idx on public.command_candidates(vacancy_id, status);
create index if not exists command_publications_status_idx on public.command_publications(status, approval_state);
create index if not exists atlas_vulnerabilities_cve_idx on public.atlas_vulnerabilities(cve);
create index if not exists atlas_vulnerabilities_retrieved_idx on public.atlas_vulnerabilities(retrieved_at desc);
create index if not exists command_incidents_status_idx on public.command_incidents(status, severity);

do $$ declare t text; begin
 for t in select unnest(array['command_members','command_audit_logs','command_vacancies','command_candidates','command_faculty','command_research_projects','command_publications','atlas_sources','atlas_vulnerabilities','atlas_annotations','command_incidents','command_academy_courses','command_academy_cohorts','command_academy_enrolments','command_academy_assessments','command_institutional_enquiries','command_technology_records','command_financial_reports']) loop
  execute format('alter table public.%I enable row level security', t);
  execute format('revoke all on public.%I from public, anon, authenticated', t);
  execute format('grant all on public.%I to service_role', t);
 end loop;
end $$;
revoke all on function public.lionsec_id() from public,anon,authenticated;
grant execute on function public.lionsec_id() to service_role;
commit;

