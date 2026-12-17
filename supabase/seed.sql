-- Sample school: Grades 1 to 12, with a login for every teacher and student.
-- Every name is made up. Safe to run more than once.
--
-- Students sign in at /school  with a username such as riya.8a
-- Teachers sign in at /staff   with an email such as teacher.8a@cognispace.example
-- Every password is Flyers@123. Never use these logins for real students.

insert into public.schools (id, name) values ('00000000-0000-4000-8000-000000000001', 'Sample School')
on conflict do nothing;

insert into public.classes (id, school_id, grade, section, join_code)
select ('00000000-0000-4000-8000-0000000000' || lpad(grade::text, 2, '0'))::uuid,
  '00000000-0000-4000-8000-000000000001', grade, 'A', 'GRADE' || grade || 'AA'
from generate_series(1, 12) as grade
on conflict do nothing;

-- The same class sizes as the sample school in src/data/sample.ts.
insert into public.students (class_id, display_name)
select c.id, n.name
from public.classes c
join unnest(array['Aarav', 'Diya', 'Ishaan', 'Kavya', 'Meera', 'Nikhil', 'Riya', 'Rohan', 'Sara', 'Vihaan', 'Zoya', 'Dev'])
  with ordinality as n(name, position) on n.position <= 8 + c.grade % 5
where c.school_id = '00000000-0000-4000-8000-000000000001'
on conflict do nothing;

select private.set_login(s.id, 'Flyers@123')
from public.students s join public.classes c on c.id = s.class_id
where c.school_id = '00000000-0000-4000-8000-000000000001'
  and not exists (select 1 from public.student_logins l where l.student_id = s.id)
order by c.grade, s.display_name;

insert into public.staff (user_id, school_id, role, display_name)
select private.create_login(t.address, 'Flyers@123', 'staff'), '00000000-0000-4000-8000-000000000001', 'teacher', t.name
from (values
  ('teacher.1a@cognispace.example', 'Ms Nisha'),
  ('teacher.2a@cognispace.example', 'Mr Sameer'),
  ('teacher.3a@cognispace.example', 'Ms Grace'),
  ('teacher.4a@cognispace.example', 'Mr Vivek'),
  ('teacher.5a@cognispace.example', 'Ms Tara'),
  ('teacher.6a@cognispace.example', 'Ms Anita'),
  ('teacher.7a@cognispace.example', 'Mr Rahul'),
  ('teacher.8a@cognispace.example', 'Ms Fatima'),
  ('teacher.9a@cognispace.example', 'Mr Joseph'),
  ('teacher.10a@cognispace.example', 'Ms Priya'),
  ('teacher.11a@cognispace.example', 'Mr Arjun'),
  ('teacher.12a@cognispace.example', 'Ms Leela')
) as t(address, name)
where not exists (select 1 from auth.users u where u.email = t.address);

-- A welcome in every room, so nobody walks into an empty chat.
insert into public.chat_messages (school_id, class_id, staff_id, author_name, author_label, kind, body)
select t.school_id, room.class_id, t.user_id, t.display_name, 'Teacher', 'announcement', room.welcome
from public.staff t
join auth.users u on u.id = t.user_id
join (
  select id as class_id, 'teacher.' || grade || 'a@cognispace.example' as address,
    'Welcome to our class chat. Cheer each other on, and ask if you get stuck.' as welcome
  from public.classes where school_id = '00000000-0000-4000-8000-000000000001' and section = 'A'
  union all
  select null, 'teacher.6a@cognispace.example',
    'Welcome to the school chat. Say hello to the other grades, and be kind.'
) as room on room.address = u.email
where not exists (select 1 from public.chat_messages m where m.staff_id = t.user_id);
