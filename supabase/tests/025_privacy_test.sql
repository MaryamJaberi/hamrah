-- Tests for 025_privacy_and_access_hardening. Creates its own users; everything is rolled back.
begin;
insert into auth.users (id, email) values
  ('bbbbbbbb-0000-0000-0000-000000000001','p1@t.test'), ('bbbbbbbb-0000-0000-0000-000000000002','p2@t.test'),
  ('bbbbbbbb-0000-0000-0000-000000000003','p3@t.test');
insert into public.profiles (id, name) values
  ('bbbbbbbb-0000-0000-0000-000000000001','P1'), ('bbbbbbbb-0000-0000-0000-000000000002','P2'),
  ('bbbbbbbb-0000-0000-0000-000000000003','P3') on conflict (id) do nothing;
create temp table t_ctx (k text primary key, v text) on commit drop;
grant all on t_ctx to anon, authenticated;

-- the internal directory, with one row owned by P1
insert into public.dh_meetups (code, title) values ('__profiles__', 'dir') on conflict (code) do nothing;
insert into public.dh_responses (meetup_id, name, data, user_id, edit_token)
  select id, 'P1', '{"about":"x"}', 'bbbbbbbb-0000-0000-0000-000000000001', 'dir-token' from public.dh_meetups where code = '__profiles__';

set local role anon;
do $$ declare c jsonb; r jsonb; g jsonb; row jsonb; linked int; begin
  assert public.dh_get('__profiles__') is null, 'directory readable';
  assert public.dh_get(' __PROFILES__ ') is null, 'directory readable with other spelling';
  assert public.dh_mine('__profiles__', 'dir-token') is null, 'directory row readable through dh_mine';
  begin perform public.dh_respond('__profiles__', null, 'x', '{}', '{}'); assert false, 'wrote to directory';
  exception when raise_exception then null; end;

  c := public.dh_create('تست', null, 'م', '[{"d":"2030-01-05"}]', false);
  insert into t_ctx values ('code', c->>'code'), ('admin', c->>'admin_token');
  for i in 1..30 loop
    r := public.dh_respond(c->>'code', null, 'n'||i, jsonb_build_object('origin', jsonb_build_object('key','c'||i), 'modes', jsonb_build_array('m'||i),
           'max_min', i, 'diet', jsonb_build_array('d'||i), 'alcohol', 'a'||i, 'smoke', 's'||i, 'can_cities', jsonb_build_array('c'||i), 'psych', '{"a":"b"}'::jsonb,
           'private_challenges', '["adhd"]'::jsonb), array['origin','psych','private_challenges']);
  end loop;
  insert into t_ctx values ('edit', r->>'edit_token');
  g := public.dh_get(c->>'code');
  assert jsonb_array_length(g->'anon') = 30, 'anon row count';
  assert (select count(distinct a->'diet'->>0) from jsonb_array_elements(g->'anon') a) = 30, 'values lost';
  assert (select bool_and(a->'origin'->>'key' = 'c'||(a->>'max_min') and a->'modes'->>0 = 'm'||(a->>'max_min')) from jsonb_array_elements(g->'anon') a), 'travel group must stay together';
  select count(*) into linked from jsonb_array_elements(g->'anon') a
    where a->'diet'->>0 = 'd'||(a->>'max_min') and substr(a->>'alcohol',2) = a->>'max_min' and substr(a->>'smoke',2) = a->>'max_min';
  assert linked < 5, 'answers of one person are still side by side';
  assert not (g->'people')::text like '%adhd%' and not (g->'people'->0 ? 'psych'), 'sensitive keys shown even if marked public';
  -- empty meetup
  c := public.dh_create('خالی', null, 'م', '[]', false);
  assert public.dh_get(c->>'code')->'anon' = '[]'::jsonb;

  -- exact place
  perform public.dh_finalize((select v from t_ctx where k='code'), (select v from t_ctx where k='admin'),
    '{"location":{"mode":"exact","city":"delft","place":"Straat 1"}}');
  g := public.dh_get((select v from t_ctx where k='code'));
  assert g::text not like '%Straat%' and (g->'final'->'location'->>'place_hidden')::boolean and g->'final'->'location'->>'city' = 'delft', 'place sent to visitor';
  assert public.dh_get((select v from t_ctx where k='code'), (select v from t_ctx where k='admin'))->'final'->'location'->>'place' = 'Straat 1', 'organizer lost the place';
  assert public.dh_mine((select v from t_ctx where k='code'), (select v from t_ctx where k='edit'))->>'place' = 'Straat 1', 'participant lost the place';
end $$;
reset role;

select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000001","role":"authenticated"}', true);
set local role authenticated;
do $$ begin
  assert jsonb_array_length(public.dh_my_meetups()) = 0, 'directory listed as a meetup';
  perform public.dh_delete_mine('__profiles__', null);
end $$;
reset role;
do $$ begin assert not exists (select 1 from public.dh_responses where user_id = 'bbbbbbbb-0000-0000-0000-000000000001'), 'cannot forget own directory row'; end $$;

-- ---------- core access checks ----------
insert into public.connections (id, user_a, user_b) values
  ('cccccccc-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000002'),
  ('cccccccc-0000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000003');
insert into public.sessions (id, connection_id, host) values
  ('dddddddd-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000001');
insert into public.requests (id, from_user, to_user) values
  ('eeeeeeee-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000003','bbbbbbbb-0000-0000-0000-000000000001');
insert into public.blocks (user_id, blocked_id) values ('bbbbbbbb-0000-0000-0000-000000000003','bbbbbbbb-0000-0000-0000-000000000001');
update public.profiles set is_mentor = true, mentor_price = 0 where id in ('bbbbbbbb-0000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000003');
set local role authenticated;
do $$ begin
  update public.sessions set notes = 'ok' where id = 'dddddddd-0000-0000-0000-000000000001';
  assert (select notes from public.sessions where id = 'dddddddd-0000-0000-0000-000000000001') = 'ok', 'host cannot update own session';
  begin update public.sessions set connection_id = 'cccccccc-0000-0000-0000-000000000002' where id = 'dddddddd-0000-0000-0000-000000000001';
    assert false, 'moved a session into someone else''s connection'; exception when insufficient_privilege then null; end;
  begin perform public.accept_request('eeeeeeee-0000-0000-0000-000000000001'); assert false, 'accepted while blocked'; exception when raise_exception then null; end;
  begin perform public.start_free_mentorship('bbbbbbbb-0000-0000-0000-000000000003'); assert false, 'mentorship while blocked'; exception when raise_exception then null; end;
  assert public.start_free_mentorship('bbbbbbbb-0000-0000-0000-000000000002') is not null, 'normal mentorship broken';
end $$;
reset role;
delete from public.blocks where user_id = 'bbbbbbbb-0000-0000-0000-000000000003';
set local role authenticated;
do $$ begin assert public.accept_request('eeeeeeee-0000-0000-0000-000000000001') is not null, 'normal accept broken'; end $$;
reset role;

select 'ALL 025 PRIVACY TESTS PASSED' as result;
rollback;
