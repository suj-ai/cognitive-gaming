-- Cognitive training: schools, classes, students and the games they play.
--
-- Who can do what
--   Staff    sign in with email. They see and manage only their own school.
--   Students are anonymous users who take a named seat with a class code, so no
--            child needs an email or password. They see only their own results.

create schema if not exists private;
grant usage on schema private to authenticated;

create type public.staff_role as enum ('owner', 'teacher', 'counsellor');
create type public.skill as enum ('memory', 'logic', 'focus', 'spatial', 'verbal');

create table public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  created_at timestamptz not null default now()
);

create table public.staff (
  user_id uuid primary key references auth.users on delete cascade,
  school_id uuid not null references public.schools on delete cascade,
  role public.staff_role not null default 'teacher',
  created_at timestamptz not null default now()
);
create index staff_school_idx on public.staff (school_id);

-- Eight characters without look-alikes (no 0, O, 1, I or L): about 40 bits.
create function private.new_join_code() returns text
language sql volatile set search_path = ''
as $$
  select string_agg(substr('23456789ABCDEFGHJKMNPQRSTUVWXYZ', 1 + get_byte(extensions.gen_random_bytes(1), 0) % 31, 1), '')
  from generate_series(1, 8);
$$;

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools on delete cascade,
  grade smallint not null check (grade between 6 and 12),
  section text not null default '' check (char_length(section) <= 12),
  join_code text not null unique default private.new_join_code(),
  created_at timestamptz not null default now(),
  unique (school_id, grade, section)
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes on delete cascade,
  -- A first name or nickname. Do not store full names.
  display_name text not null check (char_length(btrim(display_name)) between 1 and 40),
  created_at timestamptz not null default now(),
  unique (class_id, display_name)
);

-- Which student each signed-in browser is playing as.
create table public.seats (
  user_id uuid primary key references auth.users on delete cascade,
  student_id uuid not null references public.students on delete cascade,
  taken_at timestamptz not null default now()
);
create index seats_student_idx on public.seats (student_id);

create table public.game_sessions (
  id uuid primary key,
  student_id uuid not null references public.students on delete cascade,
  game_id text not null check (game_id ~ '^[a-z0-9-]{2,40}$'),
  skill public.skill not null,
  level smallint not null check (level between 1 and 10),
  next_level smallint not null check (next_level between 1 and 10),
  score integer not null check (score between 0 and 100000),
  accuracy smallint not null check (accuracy between 0 and 100),
  avg_response_ms integer check (avg_response_ms >= 0),
  best_streak smallint not null default 0 check (best_streak >= 0),
  xp smallint not null check (xp between 0 and 300),
  summary text not null default '' check (char_length(summary) <= 300),
  started_at timestamptz not null,
  finished_at timestamptz not null default now(),
  check (abs(next_level - level) <= 1)
);
create index game_sessions_student_idx on public.game_sessions (student_id, finished_at desc);

create table public.game_trials (
  session_id uuid not null references public.game_sessions on delete cascade,
  position smallint not null check (position >= 1),
  prompt text not null check (char_length(prompt) <= 2000),
  answer text not null check (char_length(answer) <= 500),
  expected text not null check (char_length(expected) <= 500),
  correct boolean not null,
  response_ms integer check (response_ms >= 0),
  -- Anything specific to one game: phase, hearts left, exposure time, options shown.
  detail jsonb not null default '{}'::jsonb,
  primary key (session_id, position)
);

-- ---------------------------------------------------------------- helpers
-- Security definer, so that policies can look across tables without recursion.

create function private.my_school_id() returns uuid
language sql stable security definer set search_path = ''
as $$ select school_id from public.staff where user_id = (select auth.uid()) $$;

create function private.my_student_id() returns uuid
language sql stable security definer set search_path = ''
as $$ select student_id from public.seats where user_id = (select auth.uid()) $$;

create function private.is_my_student(student uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select student = private.my_student_id() or exists (
    select 1 from public.students s join public.classes c on c.id = s.class_id
    where s.id = student and c.school_id = private.my_school_id()
  )
$$;

create function private.is_anonymous() returns boolean
language sql stable set search_path = ''
as $$ select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) $$;

create function private.room(target uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', c.id, 'grade', c.grade, 'section', c.section, 'code', c.join_code, 'school', sc.name,
    'students', coalesce((
      select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.display_name) order by s.display_name)
      from public.students s where s.class_id = c.id
    ), '[]'::jsonb)
  )
  from public.classes c join public.schools sc on sc.id = c.school_id
  where c.id = target
$$;

-- ---------------------------------------------------------------- row level security

alter table public.schools enable row level security;
alter table public.staff enable row level security;
alter table public.classes enable row level security;
alter table public.students enable row level security;
alter table public.seats enable row level security;
alter table public.game_sessions enable row level security;
alter table public.game_trials enable row level security;

create policy "staff see their school" on public.schools for select to authenticated
  using (id = (select private.my_school_id()));
create policy "staff see colleagues" on public.staff for select to authenticated
  using (school_id = (select private.my_school_id()));
create policy "staff manage classes" on public.classes for all to authenticated
  using (school_id = (select private.my_school_id()))
  with check (school_id = (select private.my_school_id()));
create policy "staff manage students" on public.students for all to authenticated
  using (class_id in (select id from public.classes where school_id = (select private.my_school_id())))
  with check (class_id in (select id from public.classes where school_id = (select private.my_school_id())));
create policy "students see themselves" on public.students for select to authenticated
  using (id = (select private.my_student_id()));
create policy "students see their seat" on public.seats for select to authenticated
  using (user_id = (select auth.uid()));
create policy "students leave their seat" on public.seats for delete to authenticated
  using (user_id = (select auth.uid()));
-- Results are written only by record_session below.
create policy "own or staff results" on public.game_sessions for select to authenticated
  using (private.is_my_student(student_id));
create policy "own or staff trials" on public.game_trials for select to authenticated
  using (exists (
    select 1 from public.game_sessions g where g.id = session_id and private.is_my_student(g.student_id)
  ));

-- Signed-out visitors get nothing at all.
revoke all on all tables in schema public from anon;
grant select on public.schools, public.staff, public.game_sessions, public.game_trials to authenticated;
grant select, insert, update, delete on public.classes, public.students to authenticated;
grant select, delete on public.seats to authenticated;

create view public.student_totals with (security_invoker = true) as
  select s.id as student_id, s.class_id,
    coalesce(sum(g.xp), 0)::integer as xp,
    count(g.id)::integer as sessions,
    max(g.finished_at) as last_played_at
  from public.students s left join public.game_sessions g on g.student_id = s.id
  group by s.id;
revoke all on public.student_totals from anon;
grant select on public.student_totals to authenticated;

-- ---------------------------------------------------------------- functions the app calls

-- Sets up a new teacher's school. They become its owner.
create function public.create_school(school_name text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare new_id uuid;
begin
  if auth.uid() is null or private.is_anonymous() then
    raise exception 'Sign in as staff first.' using errcode = '42501';
  end if;
  if private.my_school_id() is not null then
    raise exception 'You already have a school.' using errcode = '23505';
  end if;
  insert into public.schools (name) values (btrim(school_name)) returning id into new_id;
  insert into public.staff (user_id, school_id, role) values (auth.uid(), new_id, 'owner');
  return new_id;
end $$;

-- The class code is what lets a student see the names in a class.
-- PT404 makes the API answer 404 instead of 500.
create function public.open_class(code text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare target uuid;
begin
  select id into target from public.classes where join_code = upper(btrim(code));
  if target is null then
    raise exception 'No class has that code.' using errcode = 'PT404';
  end if;
  return private.room(target);
end $$;

create function public.take_seat(code text, student uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_anonymous() then
    raise exception 'Staff are signed in on this browser. Sign out first.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.students s join public.classes c on c.id = s.class_id
    where s.id = student and c.join_code = upper(btrim(code))
  ) then
    raise exception 'That student is not in this class.' using errcode = 'PT404';
  end if;
  insert into public.seats (user_id, student_id) values (auth.uid(), student)
  on conflict (user_id) do update set student_id = excluded.student_id, taken_at = now();
end $$;

-- The room and student this browser last sat down as, or null.
create function public.current_seat() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('room', private.room(s.class_id), 'studentId', s.id)
  from public.students s where s.id = private.my_student_id()
$$;

-- Saves a finished game and its answers together. Sending the same id twice is safe,
-- so the app can retry after a dropped connection.
create function public.record_session(session jsonb, trials jsonb) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := private.my_student_id();
  saved uuid;
begin
  if me is null then
    raise exception 'Choose your name first.' using errcode = '42501';
  end if;
  if jsonb_typeof(trials) <> 'array' or jsonb_array_length(trials) > 200 then
    raise exception 'A game can have up to 200 answers.' using errcode = '22023';
  end if;
  insert into public.game_sessions
    (id, student_id, game_id, skill, level, next_level, score, accuracy, avg_response_ms, best_streak, xp, summary, started_at)
  values (
    (session ->> 'id')::uuid, me, session ->> 'gameId', (session ->> 'skill')::public.skill,
    (session ->> 'level')::smallint, (session ->> 'nextLevel')::smallint,
    (session ->> 'score')::integer, (session ->> 'accuracy')::smallint,
    (session ->> 'avgResponseMs')::integer, (session ->> 'bestStreak')::smallint,
    (session ->> 'xp')::smallint, coalesce(session ->> 'summary', ''),
    least((session ->> 'startedAt')::timestamptz, now())
  )
  on conflict (id) do nothing
  returning id into saved;
  if saved is null then return; end if;

  insert into public.game_trials (session_id, position, prompt, answer, expected, correct, response_ms, detail)
  select saved, t.position, t.value ->> 'prompt', t.value ->> 'answer', t.value ->> 'expected',
    (t.value ->> 'correct')::boolean, (t.value ->> 'responseMs')::integer, coalesce(t.value -> 'detail', '{}'::jsonb)
  from jsonb_array_elements(trials) with ordinality as t(value, position);
end $$;

revoke execute on all functions in schema public from public, anon;
revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.create_school, public.open_class, public.take_seat, public.current_seat, public.record_session
  to authenticated;
-- Policies and column defaults run as the caller. private.room stays closed: it skips the code check.
grant execute on function
  private.new_join_code, private.my_school_id, private.my_student_id, private.is_my_student, private.is_anonymous
  to authenticated;

-- ---------------------------------------------------------------- who is in the classroom now

-- Private realtime channel "class:<id>". Only students seated in that class can join it.
create function private.my_class_topic() returns text
language sql stable security definer set search_path = ''
as $$ select 'class:' || class_id from public.students where id = private.my_student_id() $$;
revoke execute on function private.my_class_topic from public, anon;
grant execute on function private.my_class_topic to authenticated;

create policy "classmates see each other" on realtime.messages for select to authenticated
  using (extension in ('presence', 'broadcast') and (select realtime.topic()) = (select private.my_class_topic()));
create policy "classmates announce themselves" on realtime.messages for insert to authenticated
  with check (extension in ('presence', 'broadcast') and (select realtime.topic()) = (select private.my_class_topic()));
