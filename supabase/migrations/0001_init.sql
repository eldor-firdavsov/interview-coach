-- Tables ---------------------------------------------------------------

create table public.interview_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  job_description text not null check (char_length(job_description) between 100 and 12000),
  role_level text not null check (role_level in ('junior', 'mid', 'senior')),
  job_title text,
  company text,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  overall_score smallint check (overall_score between 1 and 10),
  report jsonb,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index on public.interview_sessions (user_id, created_at desc);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.interview_sessions (id) on delete cascade,
  position smallint not null check (position between 1 and 5),
  type text not null check (type in ('behavioral', 'technical', 'role_fit')),
  text text not null check (char_length(text) between 1 and 2000),
  unique (session_id, position)
);

create table public.answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null unique references public.questions (id) on delete cascade,
  answer_text text not null check (char_length(answer_text) between 1 and 4000),
  score smallint check (score between 1 and 10),
  tip text,
  provider text,
  created_at timestamptz not null default now()
);

-- Counts toward the limits. user_id deliberately has no foreign key: the count
-- must survive when a guest is merged into an account and deleted.
create table public.usage_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  is_guest boolean not null,
  ip_hash text not null,
  consumed boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.usage_events (created_at);
create index on public.usage_events (user_id);

-- Access ---------------------------------------------------------------
-- Browsers hold a key that can reach these tables directly, so grants are the
-- narrowest that work: sessions and questions are created only by the
-- functions below, and only scoring and report columns can be updated.

alter table public.interview_sessions enable row level security;
alter table public.questions enable row level security;
alter table public.answers enable row level security;
alter table public.usage_events enable row level security;

revoke all on public.interview_sessions, public.questions, public.answers, public.usage_events
  from anon, authenticated;
grant select on public.interview_sessions, public.questions, public.answers to authenticated;
grant insert (question_id, answer_text), update (score, tip, provider) on public.answers to authenticated;
grant update (report, overall_score, status, completed_at) on public.interview_sessions to authenticated;
-- The guest merge runs as service_role.
grant select, update on public.interview_sessions to service_role;

create policy "read own sessions" on public.interview_sessions
  for select to authenticated using (user_id = (select auth.uid()));

create policy "finish own open sessions" on public.interview_sessions
  for update to authenticated
  using (user_id = (select auth.uid()) and status = 'in_progress')
  with check (user_id = (select auth.uid()) and (status <> 'completed' or report is not null));

create policy "read own questions" on public.questions
  for select to authenticated using (exists (
    select 1 from public.interview_sessions s
    where s.id = session_id and s.user_id = (select auth.uid())));

create policy "read own answers" on public.answers
  for select to authenticated using (exists (
    select 1 from public.questions q join public.interview_sessions s on s.id = q.session_id
    where q.id = question_id and s.user_id = (select auth.uid())));

create policy "answer own questions" on public.answers
  for insert to authenticated with check (exists (
    select 1 from public.questions q join public.interview_sessions s on s.id = q.session_id
    where q.id = question_id and s.user_id = (select auth.uid())));

create policy "score own unscored answers" on public.answers
  for update to authenticated
  using (score is null and exists (
    select 1 from public.questions q join public.interview_sessions s on s.id = q.session_id
    where q.id = question_id and s.user_id = (select auth.uid())))
  with check (true);

-- Functions ------------------------------------------------------------

-- Claims one interview from the caller's allowance, or raises which limit was hit.
create function public.reserve_session(p_ip_hash text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  c_guest_total constant int := 2;
  c_guest_ip_daily constant int := 6;
  c_user_daily constant int := 10;
  c_global_daily constant int := 50;
  v_user uuid := auth.uid();
  v_guest boolean := coalesce((auth.jwt()->>'is_anonymous')::boolean, false);
  v_today timestamptz := date_trunc('day', now(), 'UTC');
  v_id uuid;
begin
  if v_user is null then raise exception 'no_user'; end if;
  if p_ip_hash is null or char_length(p_ip_hash) > 128 then raise exception 'invalid_ip_hash'; end if;

  -- One at a time, so parallel requests can't both pass a cap.
  perform pg_advisory_xact_lock(hashtext('reserve_session'));

  if (select count(*) from public.usage_events where created_at >= v_today) >= c_global_daily then
    raise exception 'limit_global';
  end if;

  if v_guest then
    if (select count(*) from public.usage_events
        where is_guest and ip_hash = p_ip_hash and created_at >= v_today) >= c_guest_ip_daily then
      raise exception 'limit_ip';
    end if;
    if (select count(*) from public.usage_events where user_id = v_user) >= c_guest_total then
      raise exception 'limit_guest';
    end if;
  elsif (select count(*) from public.usage_events
         where user_id = v_user and created_at >= v_today) >= c_user_daily then
    raise exception 'limit_user';
  end if;

  insert into public.usage_events (user_id, is_guest, ip_hash)
  values (v_user, v_guest, p_ip_hash) returning id into v_id;
  return v_id;
end $$;

-- Turns a reservation into a session with its five questions.
create function public.create_interview(
  p_usage_id uuid, p_job_description text, p_role_level text,
  p_job_title text, p_company text, p_questions jsonb
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if jsonb_typeof(p_questions) is distinct from 'array' or jsonb_array_length(p_questions) <> 5 then
    raise exception 'invalid_questions';
  end if;

  update public.usage_events set consumed = true
  where id = p_usage_id and user_id = auth.uid() and not consumed;
  if not found then raise exception 'invalid_reservation'; end if;

  insert into public.interview_sessions (user_id, job_description, role_level, job_title, company)
  values (auth.uid(), p_job_description, p_role_level, p_job_title, p_company)
  returning id into v_id;

  insert into public.questions (session_id, position, type, text)
  select v_id, q.ordinality, q.value->>'type', q.value->>'text'
  from jsonb_array_elements(p_questions) with ordinality q;

  return v_id;
end $$;

-- Gives a reservation back when question writing failed.
create function public.release_session(p_usage_id uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.usage_events
  where id = p_usage_id and user_id = auth.uid() and not consumed;
$$;

-- Touched by the keep-alive workflow so the free project doesn't pause.
create function public.ping() returns integer
language sql stable set search_path = '' as $$ select 1 $$;

revoke execute on function
  public.reserve_session(text), public.release_session(uuid), public.ping(),
  public.create_interview(uuid, text, text, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function
  public.reserve_session(text), public.release_session(uuid),
  public.create_interview(uuid, text, text, text, text, jsonb)
  to authenticated;
grant execute on function public.ping() to anon, authenticated;
