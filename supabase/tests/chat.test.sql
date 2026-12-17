-- Who can sign in, chat and moderate. Run with: npm run db:test
begin;
create extension if not exists pgtap with schema extensions;
select plan(35);

insert into auth.users (id, email, is_anonymous) values
  ('b0000000-0000-4000-8000-000000000001', 'teacher-c@example.com', false),
  ('b0000000-0000-4000-8000-000000000002', 'teacher-d@example.com', false),
  ('b0000000-0000-4000-8000-000000000003', null, true);

create function pg_temp.sign_in(who uuid, anonymous boolean default false) returns void language sql as $$
  select set_config('role', 'authenticated', true),
    set_config('request.jwt.claims', json_build_object('sub', who, 'role', 'authenticated', 'is_anonymous', anonymous)::text, true);
$$;
create function pg_temp.id(name text) returns uuid language sql as $$ select current_setting('test.' || name)::uuid $$;

-- School C has two classes. School D has one.
select pg_temp.sign_in('b0000000-0000-4000-8000-000000000001');
select public.create_school('School C');
insert into public.classes (school_id, grade, section) select school_id, g, 'A' from public.staff, unnest(array[7, 8]) g;
insert into public.students (class_id, display_name)
select id, n from public.classes, unnest(case grade when 7 then array['Asha', 'Bo'] else array['Cam'] end) n;
select set_config('test.' || lower(display_name), id::text, true) from public.students;
select set_config('test.class7', (select id::text from public.classes where grade = 7), true);
select set_config('test.class8', (select id::text from public.classes where grade = 8), true);
select set_config('test.code', (select join_code from public.classes where grade = 7), true);
select set_config('test.school', (select school_id::text from public.staff), true);

-- Logins
select throws_ok($$ select public.set_student_login(pg_temp.id('asha'), 'short') $$, '22023', null, 'a short password is refused');
select is(public.set_student_login(pg_temp.id('asha'), 'Password1'), 'asha.7a', 'staff can make a login');
select is(public.set_student_login(pg_temp.id('asha'), 'Password2'), 'asha.7a', 'and change its password');
select public.set_student_login(pg_temp.id('bo'), 'Password1'), public.set_student_login(pg_temp.id('cam'), 'Password1');
select throws_ok($$ select private.create_login('x@example.com', 'Password1', 'staff') $$, '42501', null, 'but cannot call the unchecked function');
select is((select count(*)::int from public.student_logins), 3, 'staff see usernames in their school only');

select pg_temp.sign_in('b0000000-0000-4000-8000-000000000002');
select public.create_school('School D');
select throws_ok($$ select public.set_student_login(pg_temp.id('asha'), 'Password3') $$, 'PT404', null, 'another school cannot change that login');
select throws_ok($$ select public.post_message(pg_temp.id('class7'), 'Hi') $$, '42501', null, 'or write in that class');

reset role;
select is((select encrypted_password from auth.users u join public.student_logins l on l.user_id = u.id where l.username = 'asha.7a')
  = extensions.crypt('Password2', (select encrypted_password from auth.users u join public.student_logins l on l.user_id = u.id where l.username = 'asha.7a')),
  true, 'the new password is the one that works');
select set_config('test.u_' || split_part(username, '.', 1), user_id::text, true) from public.student_logins
where username in ('asha.7a', 'bo.7a', 'cam.8a') and student_id in (pg_temp.id('asha'), pg_temp.id('bo'), pg_temp.id('cam'));

-- A class code
select pg_temp.sign_in('b0000000-0000-4000-8000-000000000003', true);
select throws_ok($$ select public.take_seat(current_setting('test.code'), pg_temp.id('asha')) $$, '42501', null, 'a class code cannot be used as a student with a login');
select is(public.my_chat(), null, 'and does not open chat');

-- Asha, Grade 7
select pg_temp.sign_in(pg_temp.id('u_asha'));
select is(public.my_chat() ->> 'name', 'Asha', 'a login always means the same student');
select is(public.current_seat() ->> 'studentId', current_setting('test.asha'), 'who is already seated');
select is(jsonb_array_length(public.my_chat() -> 'rooms'), 2, 'with a class room and a school room');
select throws_ok($$ select public.create_school('Mine') $$, '42501', null, 'a student cannot become staff');
select throws_ok($$ select public.set_student_login(pg_temp.id('bo'), 'Password9') $$, 'PT404', null, 'or change a classmate''s password');
select lives_ok($$ select public.post_message(pg_temp.id('class7'), ' Hello class ') $$, 'a student can write to the class');
select lives_ok($$ select public.post_message(pg_temp.id('school'), 'Hello school') $$, 'and to the school');
select throws_ok($$ select public.post_message(pg_temp.id('class8'), 'Hi') $$, '42501', null, 'but not to another class');
select throws_ok($$ select public.post_message(pg_temp.id('class7'), 'Listen', true) $$, '42501', null, 'or as an announcement');
select throws_ok($$ insert into public.chat_messages (school_id, student_id, author_name, author_label, body)
  values (pg_temp.id('school'), pg_temp.id('bo'), 'Bo', 'x', 'Fake') $$, '42501', null, 'or as somebody else');
select throws_ok($$ select public.post_message(pg_temp.id('class7'), '  ') $$, '22023', null, 'or with nothing to say');
select throws_ok($$ select count(public.post_message(pg_temp.id('class7'), 'Spam ' || n)) from generate_series(1, 5) n $$, '22023', null, 'or too fast');

-- Cam, Grade 8
select pg_temp.sign_in(pg_temp.id('u_cam'));
select results_eq($$ select body from public.chat_messages $$, array['Hello school'], 'another class sees only the school room');
select set_config('role', 'authenticated', true), set_config('realtime.topic', 'chat:' || pg_temp.id('class7'), true);
select is((select count(*)::int from realtime.messages), 0, 'and cannot listen to the class');
select set_config('realtime.topic', 'chat:' || pg_temp.id('school'), true);
select isnt((select count(*)::int from realtime.messages), 0, 'but can listen to the school');
select throws_ok($$ insert into realtime.messages (topic, extension, event, payload, private)
  values ('chat:' || pg_temp.id('school'), 'broadcast', 'message', '{}', true) $$, '42501', null, 'without being able to fake a message');

-- Bo cheers and reports
select pg_temp.sign_in(pg_temp.id('u_bo'));
select set_config('test.hello', (select id::text from public.chat_messages where body = 'Hello class'), true);
select public.cheer_message(pg_temp.id('hello'), true), public.cheer_message(pg_temp.id('hello'), true);
select is((select cheers from public.chat_messages where id = pg_temp.id('hello')), 1, 'one person counts as one cheer');
select lives_ok($$ select public.report_message(pg_temp.id('hello')) $$, 'a student can report a message');
select throws_ok($$ select public.moderate_message(pg_temp.id('hello'), true) $$, 'PT404', null, 'but not hide it');

-- The teacher moderates
select pg_temp.sign_in('b0000000-0000-4000-8000-000000000001');
select is((select count(*)::int from public.chat_reports), 1, 'the teacher sees the report');
select public.moderate_message(pg_temp.id('hello'), true);
select is((select count(*)::int from public.chat_messages where body = 'Hello class'), 1, 'and still sees the message after hiding it');
update public.students set chat_paused = true where id = pg_temp.id('bo');

select pg_temp.sign_in(pg_temp.id('u_bo'));
select is((select count(*)::int from public.chat_messages where body = 'Hello class'), 0, 'students no longer see it');
select throws_ok($$ select public.post_message(pg_temp.id('class7'), 'Hi') $$, '42501', null, 'a paused student cannot write');

-- A finished game is shared without the score
select pg_temp.sign_in(pg_temp.id('u_asha'));
select public.record_session(jsonb_build_object('id', gen_random_uuid(), 'gameId', 'robot-walk', 'skill', 'spatial', 'level', 1,
  'nextLevel', 1, 'score', 120, 'accuracy', 80, 'bestStreak', 3, 'xp', 100, 'startedAt', now()), '[]');
select is((select body from public.chat_messages where kind = 'activity'), 'robot-walk', 'finishing a game tells the class');

-- Removing a student
select pg_temp.sign_in('b0000000-0000-4000-8000-000000000001');
delete from public.students where id = pg_temp.id('asha');
reset role;
select is((select count(*)::int from auth.users where id = pg_temp.id('u_asha')), 0, 'removing a student removes the login');

select * from finish();
rollback;
