-- ============================================================
-- 025 — tighter defaults for «دورهمی» plus three access checks on core tables.
--   * dh_get: nameless answers are shuffled field by field, so one person's private answers are not
--     returned side by side. Only what the travel-time estimate needs stays together
--     (origin, modes, max_min, seats).
--   * dh_get: an exact meeting place is not sent to visitors who have neither answered nor signed in.
--     dh_mine returns it to people who answered.
--   * The internal profile directory (code '__profiles__') is not a meetup: the meetup RPCs ignore it.
--     Its rows are read and written only by /api/d/profiles (service role); dh_delete_mine still works on it.
--   * sessions_update re-checks the connection; accept_request and start_free_mentorship respect blocks and bans.
-- Works with both the old and the new client. No data is changed. Existing grants are kept.
-- Depends on: 001, 002, 003, 020, 021, 023, 024. Idempotent.
-- ============================================================

create or replace function public.dh_get(p_code text, p_admin text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare m public.dh_meetups; people jsonb; agg jsonb; me uuid := public.dh_me(); is_admin boolean; fin jsonb;
begin
  select * into m from public.dh_meetups where code = lower(trim(p_code)) and code <> '__profiles__';
  if m.id is null then return null; end if;
  is_admin := (p_admin is not null and p_admin = m.admin_token) or (me is not null and me = m.organizer_id);

  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'name', r.name, 'member', r.user_id is not null) ||
           coalesce((select jsonb_object_agg(k, r.data->k) from unnest(r.public_fields) k
                     where r.data ? k and k not in ('private_challenges','psych','email')), '{}')
         order by r.created_at), '[]')
    into people from public.dh_responses r where r.meetup_id = m.id;

  -- every group of keys gets its own random order
  with groups(gid, keys) as (values
      (1, array['origin','modes','max_min','seats']),
      (2, array['night_alone']), (3, array['avail']), (4, array['activities']), (5, array['diet']),
      (6, array['allergy']), (7, array['budget']), (8, array['alcohol']), (9, array['smoke']),
      (10, array['weed']), (11, array['langs']), (12, array['photo']), (13, array['quiet']),
      (14, array['access']), (15, array['hobbies']), (16, array['until']),
      (17, array['can_cities']), (18, array['free_windows'])),
  placed as (
    select g.keys, r.data, row_number() over (partition by g.gid order by random()) as pos
    from public.dh_responses r cross join groups g where r.meetup_id = m.id),
  mixed as (
    select p.pos, jsonb_object_agg(k, p.data->k) as o from placed p, unnest(p.keys) k group by p.pos)
  select coalesce(jsonb_agg(mixed.o order by mixed.pos), '[]') into agg from mixed;

  fin := m.final;
  if not is_admin and me is null and fin->'location'->>'mode' = 'exact'
     and coalesce(fin->'location'->>'place','') <> '' then
    fin := jsonb_set(fin #- '{location,place}', '{location,place_hidden}', 'true');
  end if;

  return jsonb_build_object('code', m.code, 'title', m.title, 'note', m.note, 'organizer_name', m.organizer_name,
    'options', m.options, 'women_only', m.women_only, 'final', fin, 'created_at', m.created_at,
    'expires_at', m.expires_at, 'is_archived', coalesce(m.is_archived, false),
    'is_expired', case when m.expires_at is not null then m.expires_at < now() else false end,
    'is_admin', is_admin, 'admin_token', case when is_admin then m.admin_token end,
    'plan_id', case when me is not null and m.plan_id is not null and public.outing_is_member(m.plan_id, me) then m.plan_id end,
    'has_plan', m.plan_id is not null,
    'my_edit', (select r.edit_token from public.dh_responses r where me is not null and r.meetup_id = m.id and r.user_id = me),
    'count', jsonb_array_length(people), 'people', people, 'anon', agg);
end $$;

-- same as 021, minus the internal directory
create or replace function public.dh_respond(p_code text, p_edit text, p_name text, p_data jsonb, p_public text[])
returns jsonb language plpgsql security definer set search_path = public as $$
declare m public.dh_meetups; r public.dh_responses; me uuid := public.dh_me();
begin
  select * into m from public.dh_meetups where code = lower(trim(p_code)) and code <> '__profiles__';
  if m.id is null then raise exception 'not_found'; end if;
  if jsonb_typeof(coalesce(p_data,'{}')) <> 'object' then raise exception 'bad_data'; end if;
  if p_edit is not null then
    update public.dh_responses set name = left(trim(p_name),40), data = p_data, public_fields = coalesce(p_public[1:40],'{}'),
           updated_at = now(), user_id = coalesce(user_id, me)
    where meetup_id = m.id and edit_token = p_edit returning * into r;
  end if;
  if r.id is null and me is not null then
    update public.dh_responses set name = left(trim(p_name),40), data = p_data, public_fields = coalesce(p_public[1:40],'{}'), updated_at = now()
    where meetup_id = m.id and user_id = me returning * into r;
  end if;
  if r.id is null then
    if (select count(*) from public.dh_responses where meetup_id = m.id) >= 40 then raise exception 'full'; end if;
    insert into public.dh_responses (meetup_id, name, data, public_fields, user_id)
    values (m.id, left(trim(p_name),40), coalesce(p_data,'{}'), coalesce(p_public[1:40],'{}'), me) returning * into r;
  end if;
  if me is not null then perform public.dh_save_prefs(me, p_name, p_data, p_public); end if;
  return jsonb_build_object('edit_token', r.edit_token, 'id', r.id);
end $$;

create or replace function public.dh_mine(p_code text, p_edit text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', r.id, 'name', r.name, 'data', r.data, 'public_fields', to_jsonb(r.public_fields),
                            'edit_token', r.edit_token, 'place', m.final->'location'->>'place')
  from public.dh_responses r join public.dh_meetups m on m.id = r.meetup_id
  where m.code = lower(trim(p_code)) and m.code <> '__profiles__'
    and ((p_edit is not null and r.edit_token = p_edit) or (public.dh_me() is not null and r.user_id = public.dh_me()))
  limit 1;
$$;

create or replace function public.dh_my_meetups() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by (x->>'created_at') desc), '[]') from (
    select jsonb_build_object('code', m.code, 'title', m.title, 'final', m.final, 'created_at', m.created_at,
      'is_admin', coalesce(m.organizer_id = public.dh_me(), false),
      'answered', exists (select 1 from public.dh_responses r where r.meetup_id = m.id and r.user_id = public.dh_me()),
      'count', (select count(*) from public.dh_responses r where r.meetup_id = m.id)) x
    from public.dh_meetups m
    where public.dh_me() is not null and m.code <> '__profiles__'
      and (m.organizer_id = public.dh_me() or exists (select 1 from public.dh_responses r where r.meetup_id = m.id and r.user_id = public.dh_me()))
    order by m.created_at desc limit 30) t;
$$;

-- ---------- core tables ----------
drop policy if exists sessions_update on public.sessions;
create policy sessions_update on public.sessions for update to authenticated
  using (host = auth.uid()) with check (host = auth.uid() and public.is_participant(connection_id));

create or replace function public.accept_request(p_request uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare r public.requests; v_conn uuid; a uuid; b uuid;
begin
  select * into r from public.requests where id = p_request for update;
  if r.id is null or r.to_user <> auth.uid() or r.status <> 'pending'
     or public.is_blocked_between(r.from_user, r.to_user)
     or exists (select 1 from public.profiles p where p.id in (r.from_user, r.to_user) and p.is_banned) then
    raise exception 'request not found';
  end if;
  update public.requests set status = 'accepted' where id = r.id;
  a := least(r.from_user, r.to_user); b := greatest(r.from_user, r.to_user);
  insert into public.connections (user_a, user_b, kind) values (a, b, 'buddy')
    on conflict (user_a, user_b, kind) do update set status = 'active'
    returning id into v_conn;
  if r.message is not null then
    insert into public.messages (connection_id, sender, body, created_at)
    values (v_conn, r.from_user, r.message, r.created_at);
  end if;
  return v_conn;
end $$;

create or replace function public.start_free_mentorship(p_mentor uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare m public.profiles; v_conn uuid;
begin
  select * into m from public.profiles where id = p_mentor;
  if m.id is null or not m.is_mentor or m.mentor_price <> 0 or m.id = auth.uid() or m.is_banned
     or public.is_blocked_between(auth.uid(), p_mentor)
     or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_banned) then
    raise exception 'not a free mentor';
  end if;
  insert into public.connections (user_a, user_b, kind)
  values (least(auth.uid(), p_mentor), greatest(auth.uid(), p_mentor), 'mentorship')
  on conflict (user_a, user_b, kind) do update set status = 'active'
  returning id into v_conn;
  return v_conn;
end $$;
