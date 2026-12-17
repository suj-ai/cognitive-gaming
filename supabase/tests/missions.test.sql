-- Missions, and who can use AI and how often. Run with: npm run db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

insert into auth.users (id, email, is_anonymous) values
  ('a0000000-0000-4000-8000-000000000001', 'teacher-a@example.com', false),
  ('a0000000-0000-4000-8000-000000000002', 'teacher-b@example.com', false),
  ('a0000000-0000-4000-8000-000000000003', null, true),
  ('a0000000-0000-4000-8000-000000000004', null, true);

create function pg_temp.sign_in(n int, anonymous boolean) returns void language sql as $$
  select set_config('role', 'authenticated', true),
    set_config('request.jwt.claims', json_build_object(
      'sub', 'a0000000-0000-4000-8000-00000000000' || n, 'role', 'authenticated', 'is_anonymous', anonymous)::text, true);
$$;
create function pg_temp.mission(level int, next_level int, extra jsonb) returns jsonb language sql as $$
  select jsonb_build_object('id', gen_random_uuid(), 'gameId', 'shape-dock', 'skill', 'focus', 'level', level, 'nextLevel', next_level,
    'score', 120, 'accuracy', 80, 'avgResponseMs', 1200, 'bestStreak', 3, 'xp', 100, 'summary', 'ok', 'startedAt', now()) || extra;
$$;

-- Signed out
set local role anon;
select throws_ok($$ select public.claim_ai_call() $$, '42501', null, 'signed-out visitors cannot use AI');
select throws_ok($$ select * from public.ai_calls $$, '42501', null, 'or read the counts');
reset role;

-- A teacher without a school, then with one
select pg_temp.sign_in(1, false);
select throws_ok($$ select public.claim_ai_call() $$, '42501', null, 'an account without a school cannot use AI');
select public.create_school('School A');
select is(public.claim_ai_call(), true, 'a teacher can');
select throws_ok($$ select * from public.ai_calls $$, '42501', null, 'but cannot read the counts');
select throws_ok($$ delete from public.ai_calls $$, '42501', null, 'or reset them');
insert into public.classes (school_id, grade, section) select school_id, 7, 'A' from public.staff;
insert into public.students (class_id, display_name) select id, 'Asha' from public.classes;
select set_config('test.code', (select join_code from public.classes), true);
select set_config('test.asha', (select id::text from public.students), true);

-- A student
select pg_temp.sign_in(3, true);
select throws_ok($$ select public.claim_ai_call() $$, '42501', null, 'a visitor without a seat cannot use AI');
select public.take_seat(current_setting('test.code'), current_setting('test.asha')::uuid);
select is((select count(*)::int from generate_series(1, 80) where public.claim_ai_call()), 80, 'a student gets 80 calls an hour');
select is(public.claim_ai_call(), false, 'and then has to wait');

select lives_ok($$ select public.record_session(pg_temp.mission(3, 6, '{"metrics":{"impulseControl":80},"path":[{"at":0,"level":3},{"at":9,"level":6}]}'), '[]') $$, 'a mission can move three levels');
select throws_ok($$ select public.record_session(pg_temp.mission(3, 7, '{"metrics":{},"path":[]}'), '[]') $$, '23514', null, 'but not four');
select throws_ok($$ select public.record_session(pg_temp.mission(3, 5, '{"path":null}'), '[]') $$, '23514', null, 'a game without a path still moves one at most');
select throws_ok($$ select public.record_session(pg_temp.mission(3, 3, '{"metrics":"text"}'), '[]') $$, '23514', null, 'measures have to be an object');
select throws_ok($$ select public.record_session(pg_temp.mission(3, 3, jsonb_build_object('metrics', jsonb_build_object('x', (select string_agg(md5(i::text), '') from generate_series(1, 400) i)))), '[]') $$, '23514', null, 'and cannot be huge');
select lives_ok($$ select public.record_session(pg_temp.mission(3, 4, '{"metrics":null,"path":null}'), '[]') $$, 'puzzle games save without them');

-- Who sees the measures
select pg_temp.sign_in(2, false);
select public.create_school('School B');
select is((select count(*)::int from public.game_sessions), 0, 'another school sees no measures');
select pg_temp.sign_in(1, false);
select is((select metrics ->> 'impulseControl' from public.game_sessions where path is not null), '80', 'the student''s teacher does');

select * from finish();
rollback;
