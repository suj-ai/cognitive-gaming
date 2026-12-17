-- Who can see and change what. Run with: npm run db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(25);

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
create function pg_temp.session(id uuid, level int, next_level int) returns jsonb language sql as $$
  select jsonb_build_object('id', id, 'gameId', 'robot-walk', 'skill', 'spatial', 'level', level, 'nextLevel', next_level,
    'score', 120, 'accuracy', 80, 'avgResponseMs', 4000, 'bestStreak', 3, 'xp', 100, 'summary', 'ok', 'startedAt', now());
$$;

-- Signed out
set local role anon;
select throws_ok($$ select * from public.students $$, '42501', null, 'signed-out visitors cannot read students');
select throws_ok($$ select public.open_class('GRADE8AA') $$, '42501', null, 'signed-out visitors cannot open a class');
reset role;

-- Teacher A
select pg_temp.sign_in(1, false);
select lives_ok($$ select public.create_school('School A') $$, 'a teacher can set up a school');
select throws_ok($$ select public.create_school('Second') $$, '23505', null, 'but only one');
select lives_ok($$ insert into public.classes (school_id, grade, section) select school_id, 7, 'A' from public.staff $$, 'and add a class');
select lives_ok($$ insert into public.students (class_id, display_name) select id, n from public.classes, unnest(array['Asha', 'Bo']) n $$, 'and students');
select is((select count(*)::int from public.classes), 1, 'and sees only their own class, not the sample one');
select matches((select join_code from public.classes), '^[2-9A-HJKMNP-Z]{8}$', 'which has an easy to read code');
select set_config('test.code', (select join_code from public.classes), true);
select set_config('test.asha', (select id::text from public.students where display_name = 'Asha'), true);
select set_config('test.bo', (select id::text from public.students where display_name = 'Bo'), true);
select throws_ok($$ select public.take_seat(current_setting('test.code'), current_setting('test.asha')::uuid) $$, '42501', null, 'staff cannot sit down as a student');

-- Teacher B
select pg_temp.sign_in(2, false);
select public.create_school('School B');
select is((select count(*)::int from public.students), 0, 'another school sees none of those students');
select throws_ok($$ insert into public.students (class_id, display_name) values ('00000000-0000-4000-8000-000000000008', 'X') $$, '42501', null, 'and cannot add to a class elsewhere');
select lives_ok($$ insert into public.classes (school_id, grade, section) select school_id, g, 'A' from public.staff, unnest(array[1, 12]) g $$, 'classes run from Grade 1 to Grade 12');
select throws_ok($$ insert into public.classes (school_id, grade, section) select school_id, 0, 'A' from public.staff $$, '23514', null, 'nothing comes before Grade 1');
select throws_ok($$ insert into public.classes (school_id, grade, section) select school_id, 13, 'A' from public.staff $$, '23514', null, 'or after Grade 12');

-- Student 1 sits down as Asha and plays
select pg_temp.sign_in(3, true);
select throws_ok($$ select public.create_school('Mine') $$, '42501', null, 'students cannot create schools');
select throws_ok($$ select public.open_class('WRONGCODE') $$, 'PT404', null, 'a wrong code opens nothing');
select throws_ok($$ select public.record_session(pg_temp.session(gen_random_uuid(), 2, 3), '[]') $$, '42501', null, 'no results without a seat');
select is(jsonb_array_length(public.open_class(lower(current_setting('test.code'))) -> 'students'), 2, 'the right code lists the class');
select public.take_seat(current_setting('test.code'), current_setting('test.asha')::uuid);
select public.record_session(pg_temp.session('b0000000-0000-4000-8000-000000000001', 2, 3), '[{"prompt":"p","answer":"a","expected":"a","correct":true,"responseMs":900}]');
select public.record_session(pg_temp.session('b0000000-0000-4000-8000-000000000001', 2, 3), '[{"prompt":"p","answer":"a","expected":"a","correct":true,"responseMs":900}]');
select results_eq($$ select sessions, xp from public.student_totals $$, $$ values (1, 100) $$, 'sending a result twice saves it once');
select throws_ok($$ select public.record_session(pg_temp.session(gen_random_uuid(), 2, 9), '[]') $$, '23514', null, 'a level can move by one at most');
select throws_ok($$ insert into public.game_sessions (id, student_id, game_id, skill, level, next_level, score, accuracy, xp, started_at) values (gen_random_uuid(), current_setting('test.bo')::uuid, 'x-x', 'memory', 1, 1, 1, 1, 1, now()) $$, '42501', null, 'results cannot be written around the function');

-- Student 2 is Bo
select pg_temp.sign_in(4, true);
select public.take_seat(current_setting('test.code'), current_setting('test.bo')::uuid);
select is((select count(*)::int from public.game_sessions), 0, 'a classmate cannot see those results');
select is((select count(*)::int from public.game_trials), 0, 'or the answers');
select is((select count(*)::int from public.students), 1, 'and can read only their own row');

-- Teacher A again
select pg_temp.sign_in(1, false);
select is((select count(*)::int from public.game_trials), 1, 'the teacher sees the answers');

select * from finish();
rollback;
