-- Nobody has an interview limit of their own any more. Only the shared daily one is left,
-- which stops a script from filling the database.
create or replace function public.reserve_session(p_ip_hash text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  c_global_daily constant int := 50;
  v_user uuid := auth.uid();
  v_id uuid;
begin
  if v_user is null then raise exception 'no_user'; end if;
  if p_ip_hash is null or char_length(p_ip_hash) > 128 then raise exception 'invalid_ip_hash'; end if;

  -- One at a time, so parallel requests can't both pass the limit.
  perform pg_advisory_xact_lock(hashtext('reserve_session'));

  if (select count(*) from public.usage_events
      where created_at >= date_trunc('day', now(), 'UTC')) >= c_global_daily then
    raise exception 'limit_global';
  end if;

  insert into public.usage_events (user_id, is_guest, ip_hash)
  values (v_user, coalesce((auth.jwt()->>'is_anonymous')::boolean, false), p_ip_hash) returning id into v_id;
  return v_id;
end $$;
