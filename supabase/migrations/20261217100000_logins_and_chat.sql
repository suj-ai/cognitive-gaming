-- Student logins and realtime chat.
--
-- Who can do what
--   Students with a login chat in two rooms: their class and the whole school.
--   Staff chat in, and can moderate, every room in their own school.
--   Students who only have a class code cannot chat, because anyone with the code
--   could pick a name and speak as that student.
--
-- There are no private messages, so staff can always read what students write.

-- ---------------------------------------------------------------- logins

alter table public.staff add column display_name text not null default 'Teacher'
  check (char_length(btrim(display_name)) between 1 and 60);
alter table public.students add column chat_paused boolean not null default false;

-- Supabase Auth needs an email, so a username becomes an address on a reserved domain
-- that can never receive mail. Nobody's real email is stored.
create table public.student_logins (
  student_id uuid primary key references public.students on delete cascade,
  user_id uuid not null unique references auth.users on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9.]{3,60}$'),
  created_at timestamptz not null default now()
);
alter table public.student_logins enable row level security;
revoke all on public.student_logins from anon, authenticated;
grant select on public.student_logins to authenticated;
create policy "staff see logins" on public.student_logins for select to authenticated
  using (student_id in (
    select s.id from public.students s join public.classes c on c.id = s.class_id
    where c.school_id = (select private.my_school_id())
  ));

-- Removing a student removes their login too.
create function private.delete_login_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  delete from auth.users where id = old.user_id;
  return null;
end $$;
create trigger student_logins_deleted after delete on public.student_logins
  for each row execute function private.delete_login_user();

-- The empty strings matter: Supabase Auth cannot read a null in those columns.
create function private.create_login(address text, secret text, person text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare new_id uuid := gen_random_uuid();
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    '00000000-0000-0000-0000-000000000000', new_id, 'authenticated', 'authenticated', address,
    extensions.crypt(secret, extensions.gen_salt('bf', 10)), now(),
    jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'), 'role', person),
    '{}'::jsonb, now(), now(), '', '', '', ''
  );
  insert into auth.identities (id, user_id, provider_id, provider, identity_data, created_at, updated_at)
  values (gen_random_uuid(), new_id, new_id::text, 'email',
    jsonb_build_object('sub', new_id::text, 'email', address, 'email_verified', true), now(), now());
  return new_id;
end $$;

-- Makes a login such as riya.8a, or changes the password of the one they have.
create function private.set_login(student uuid, secret text) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  login public.student_logins;
  base text;
  name text;
  extra int := 1;
begin
  select * into login from public.student_logins l where l.student_id = student;
  if found then
    update auth.users set encrypted_password = extensions.crypt(secret, extensions.gen_salt('bf', 10)), updated_at = now()
    where id = login.user_id;
    -- Signs out anyone still using the old password.
    delete from auth.sessions where user_id = login.user_id;
    return login.username;
  end if;

  select coalesce(nullif(regexp_replace(lower(s.display_name), '[^a-z0-9]', '', 'g'), ''), 'student')
    || '.' || c.grade || regexp_replace(lower(c.section), '[^a-z0-9]', '', 'g')
  into strict base
  from public.students s join public.classes c on c.id = s.class_id where s.id = student;
  name := base;
  while exists (select 1 from public.student_logins l where l.username = name) loop
    extra := extra + 1;
    name := base || '.' || extra;
  end loop;

  insert into public.student_logins (student_id, user_id, username)
  values (student, private.create_login(name || '@students.cognispace.example', secret, 'student'), name);
  -- From now on only the login speaks for this student.
  delete from public.seats where student_id = student;
  return name;
end $$;

create function public.set_student_login(student uuid, password text) returns text
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.students s join public.classes c on c.id = s.class_id
    where s.id = student and c.school_id = private.my_school_id()
  ) then
    raise exception 'That student is not in your school.' using errcode = 'PT404';
  end if;
  -- bcrypt reads only the first 72 bytes.
  if password is null or char_length(password) < 8 or octet_length(password) > 72 then
    raise exception 'Use a password of 8 to 72 characters.' using errcode = '22023';
  end if;
  return private.set_login(student, password);
end $$;

-- A login always means the same student. A seat is only for students without one.
create or replace function private.my_student_id() returns uuid
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    (select student_id from public.student_logins where user_id = (select auth.uid())),
    (select student_id from public.seats where user_id = (select auth.uid()))
  )
$$;

create or replace function public.take_seat(code text, student uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_anonymous() then
    raise exception 'Someone is signed in on this browser. Sign out first.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.students s join public.classes c on c.id = s.class_id
    where s.id = student and c.join_code = upper(btrim(code))
  ) then
    raise exception 'That student is not in this class.' using errcode = 'PT404';
  end if;
  if exists (select 1 from public.student_logins l where l.student_id = student) then
    raise exception 'That student has a login. Sign in with the username and password.' using errcode = '42501';
  end if;
  insert into public.seats (user_id, student_id) values (auth.uid(), student)
  on conflict (user_id) do update set student_id = excluded.student_id, taken_at = now();
end $$;

-- Students are no longer all anonymous, so check that a student is not becoming staff.
create or replace function public.create_school(school_name text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare new_id uuid;
begin
  if auth.uid() is null or private.is_anonymous() or private.my_student_id() is not null then
    raise exception 'Sign in as staff first.' using errcode = '42501';
  end if;
  if private.my_school_id() is not null then
    raise exception 'You already have a school.' using errcode = '23505';
  end if;
  insert into public.schools (name) values (btrim(school_name)) returning id into new_id;
  insert into public.staff (user_id, school_id, role) values (auth.uid(), new_id, 'owner');
  return new_id;
end $$;

-- ---------------------------------------------------------------- chat

create type public.message_kind as enum ('message', 'announcement', 'activity');

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools on delete cascade,
  -- Null means the whole school.
  class_id uuid references public.classes on delete cascade,
  room_id uuid not null generated always as (coalesce(class_id, school_id)) stored,
  student_id uuid references public.students on delete cascade,
  staff_id uuid references public.staff on delete cascade,
  -- Kept on the message, because students cannot read the student list.
  author_name text not null,
  author_label text not null,
  kind public.message_kind not null default 'message',
  -- For an activity, the id of the game that was finished.
  body text not null check (char_length(body) between 1 and 500),
  cheers integer not null default 0,
  hidden_at timestamptz,
  created_at timestamptz not null default now(),
  check (num_nonnulls(student_id, staff_id) = 1)
);
create index chat_messages_room_idx on public.chat_messages (room_id, created_at desc);
create index chat_messages_student_idx on public.chat_messages (student_id, created_at desc);

create table public.chat_cheers (
  message_id uuid not null references public.chat_messages on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  primary key (message_id, user_id)
);
create table public.chat_reports (
  message_id uuid not null references public.chat_messages on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (message_id, user_id)
);

-- A room is a class or a whole school.
create function private.my_rooms() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select unnest(array[c.id, c.school_id])
  from public.student_logins l
  join public.students s on s.id = l.student_id
  join public.classes c on c.id = s.class_id
  where l.user_id = (select auth.uid())
  union all
  select school_id from public.staff where user_id = (select auth.uid())
  union all
  select c.id from public.classes c join public.staff t on t.school_id = c.school_id
  where t.user_id = (select auth.uid())
$$;

alter table public.chat_messages enable row level security;
alter table public.chat_cheers enable row level security;
alter table public.chat_reports enable row level security;
revoke all on public.chat_messages, public.chat_cheers, public.chat_reports from anon, authenticated;
grant select on public.chat_messages, public.chat_cheers, public.chat_reports to authenticated;

-- Written only by the functions below. Hidden messages stay visible to staff.
create policy "people read their rooms" on public.chat_messages for select to authenticated
  using (
    room_id in (select private.my_rooms())
    and (hidden_at is null or school_id = (select private.my_school_id()))
  );
create policy "people see their own cheers" on public.chat_cheers for select to authenticated
  using (user_id = (select auth.uid()));
create policy "people see their own reports, staff see all" on public.chat_reports for select to authenticated
  using (user_id = (select auth.uid()) or exists (
    select 1 from public.chat_messages m where m.id = message_id and m.school_id = (select private.my_school_id())
  ));

-- Who the signed-in person is in chat, and their rooms. Null when they cannot chat.
create function public.my_chat() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', s.id, 'role', 'student', 'name', s.display_name,
    'rooms', jsonb_build_array(
      jsonb_build_object('id', c.id, 'grade', c.grade, 'section', c.section),
      jsonb_build_object('id', c.school_id)
    ))
  from public.student_logins l
  join public.students s on s.id = l.student_id
  join public.classes c on c.id = s.class_id
  where l.user_id = (select auth.uid())
  union all
  select jsonb_build_object(
    'id', t.user_id, 'role', 'staff', 'name', t.display_name,
    'rooms', jsonb_build_array(jsonb_build_object('id', t.school_id)) || coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'grade', c.grade, 'section', c.section) order by c.grade, c.section)
      from public.classes c where c.school_id = t.school_id
    ), '[]'::jsonb))
  from public.staff t where t.user_id = (select auth.uid())
$$;

create function public.post_message(room uuid, body text, announce boolean default false) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  words text := btrim(body);
  teacher public.staff;
  me record;
  target_class uuid;
  target_school uuid;
begin
  if room is null or room not in (select private.my_rooms()) then
    raise exception 'You are not in that room.' using errcode = '42501';
  end if;
  if words is null or char_length(words) not between 1 and 500 then
    raise exception 'Write a message of up to 500 characters.' using errcode = '22023';
  end if;
  select c.id, c.school_id into target_class, target_school from public.classes c where c.id = room;
  target_school := coalesce(target_school, room);

  select * into teacher from public.staff t where t.user_id = auth.uid();
  if found then
    insert into public.chat_messages (school_id, class_id, staff_id, author_name, author_label, kind, body)
    values (target_school, target_class, teacher.user_id, teacher.display_name,
      case teacher.role when 'counsellor' then 'Counsellor' else 'Teacher' end,
      case when announce then 'announcement' else 'message' end::public.message_kind, words);
    return;
  end if;

  if announce then
    raise exception 'Only staff can make announcements.' using errcode = '42501';
  end if;
  -- Locked, so that messages sent at the same moment are counted one by one.
  select s.id, s.display_name, s.chat_paused, c.grade, c.section into me
  from public.students s join public.classes c on c.id = s.class_id
  where s.id = private.my_student_id() for update of s;
  if me.chat_paused then
    raise exception 'Your teacher has paused chat for you.' using errcode = '42501';
  end if;
  if (select count(*) from public.chat_messages m
      where m.student_id = me.id and m.kind = 'message' and m.created_at > now() - interval '10 seconds') >= 5 then
    raise exception 'That is a lot of messages. Wait a few seconds.' using errcode = '22023';
  end if;
  insert into public.chat_messages (school_id, class_id, student_id, author_name, author_label, body)
  values (target_school, target_class, me.id, me.display_name, btrim('Grade ' || me.grade || ' ' || me.section), words);
end $$;

create function public.cheer_message(message uuid, cheering boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform 1 from public.chat_messages m
  where m.id = message and m.hidden_at is null and m.room_id in (select private.my_rooms()) for update;
  if not found then
    raise exception 'That message is no longer here.' using errcode = 'PT404';
  end if;
  if cheering then
    insert into public.chat_cheers (message_id, user_id) values (message, auth.uid()) on conflict do nothing;
  else
    delete from public.chat_cheers c where c.message_id = message and c.user_id = auth.uid();
  end if;
  update public.chat_messages m
  set cheers = (select count(*) from public.chat_cheers c where c.message_id = message)
  where m.id = message;
end $$;

create function public.report_message(message uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare school uuid;
begin
  select m.school_id into school from public.chat_messages m
  where m.id = message and m.hidden_at is null and m.room_id in (select private.my_rooms());
  if not found then
    raise exception 'That message is no longer here.' using errcode = 'PT404';
  end if;
  insert into public.chat_reports (message_id, user_id) values (message, auth.uid()) on conflict do nothing;
  perform realtime.send(jsonb_build_object('id', message), 'report', 'staff:' || school, true);
end $$;

-- Staff hide a message or keep it. Either way its reports are dealt with.
create function public.moderate_message(message uuid, hide boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.chat_messages m set hidden_at = case when hide then coalesce(m.hidden_at, now()) end
  where m.id = message and m.school_id = private.my_school_id();
  if not found then
    raise exception 'That message is not in your school.' using errcode = 'PT404';
  end if;
  delete from public.chat_reports r where r.message_id = message;
end $$;

-- Tells the class that someone finished a game. Never the score.
create function private.share_activity() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.chat_messages (school_id, class_id, student_id, author_name, author_label, kind, body)
  select c.school_id, c.id, s.id, s.display_name, btrim('Grade ' || c.grade || ' ' || c.section), 'activity', new.game_id
  from public.students s join public.classes c on c.id = s.class_id
  where s.id = new.student_id and not s.chat_paused;
  return null;
end $$;
create trigger game_sessions_shared after insert on public.game_sessions
  for each row execute function private.share_activity();

-- ---------------------------------------------------------------- realtime
-- "chat:<room>"    new and changed messages, sent by the database, and who is here
-- "staff:<school>" reports
-- People can only announce their presence. They cannot broadcast, so nobody can fake a message.

create function private.broadcast_message() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform realtime.send(
    case when new.hidden_at is null then to_jsonb(new)
      -- Students are listening too, so do not repeat what was hidden.
      else jsonb_build_object('id', new.id, 'room_id', new.room_id, 'hidden_at', new.hidden_at) end,
    'message', 'chat:' || new.room_id, true);
  return null;
end $$;
create trigger chat_messages_broadcast after insert or update on public.chat_messages
  for each row execute function private.broadcast_message();

create function private.my_chat_topics() returns setof text
language sql stable security definer set search_path = ''
as $$
  select 'chat:' || room from private.my_rooms() as room
  union all
  select 'staff:' || school_id from public.staff where user_id = (select auth.uid())
$$;

create policy "people listen to their rooms" on realtime.messages for select to authenticated
  using (extension in ('presence', 'broadcast') and (select realtime.topic()) in (select private.my_chat_topics()));
create policy "people say they are here" on realtime.messages for insert to authenticated
  with check (extension = 'presence' and (select realtime.topic()) in (select private.my_chat_topics()));

revoke execute on all functions in schema public from public, anon;
revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.set_student_login, public.my_chat, public.post_message, public.cheer_message,
  public.report_message, public.moderate_message
  to authenticated;
-- Policies run as the caller. The login functions stay closed: they skip every check.
grant execute on function private.my_rooms, private.my_chat_topics to authenticated;
