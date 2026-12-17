-- Adaptive missions and AI.
--
--   game_sessions.metrics  what a mission measured: speed, steadiness, attention and so on
--   game_sessions.path     the level as it moved during play
--   ai_calls               how many AI calls each person made, so one account cannot run up a bill

alter table public.game_sessions
  add column metrics jsonb check (jsonb_typeof(metrics) = 'object' and pg_column_size(metrics) <= 4000),
  add column path jsonb check (jsonb_typeof(path) = 'array' and pg_column_size(path) <= 8000);

-- A mission adapts during play, so it can end up to three levels from where it started.
do $$
declare old_check text;
begin
  select conname into strict old_check from pg_constraint
  where conrelid = 'public.game_sessions'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%abs%';
  execute format('alter table public.game_sessions drop constraint %I', old_check);
end $$;
alter table public.game_sessions add constraint game_sessions_level_move
  check (abs(next_level - level) <= case when path is null then 1 else 3 end);

create or replace function public.record_session(session jsonb, trials jsonb) returns void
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
    (id, student_id, game_id, skill, level, next_level, score, accuracy, avg_response_ms, best_streak, xp, summary, started_at,
     metrics, path)
  values (
    (session ->> 'id')::uuid, me, session ->> 'gameId', (session ->> 'skill')::public.skill,
    (session ->> 'level')::smallint, (session ->> 'nextLevel')::smallint,
    (session ->> 'score')::integer, (session ->> 'accuracy')::smallint,
    (session ->> 'avgResponseMs')::integer, (session ->> 'bestStreak')::smallint,
    (session ->> 'xp')::smallint, coalesce(session ->> 'summary', ''),
    least((session ->> 'startedAt')::timestamptz, now()),
    -- A JSON null means the same as leaving it out.
    nullif(session -> 'metrics', 'null'::jsonb), nullif(session -> 'path', 'null'::jsonb)
  )
  on conflict (id) do nothing
  returning id into saved;
  if saved is null then return; end if;

  insert into public.game_trials (session_id, position, prompt, answer, expected, correct, response_ms, detail)
  select saved, t.position, t.value ->> 'prompt', t.value ->> 'answer', t.value ->> 'expected',
    (t.value ->> 'correct')::boolean, (t.value ->> 'responseMs')::integer, coalesce(t.value -> 'detail', '{}'::jsonb)
  from jsonb_array_elements(trials) with ordinality as t(value, position);
end $$;

-- ---------------------------------------------------------------- AI calls

create table public.ai_calls (
  user_id uuid not null references auth.users on delete cascade,
  hour timestamptz not null,
  calls integer not null default 1,
  primary key (user_id, hour)
);
-- No policies and no grants: only the function below touches it.
alter table public.ai_calls enable row level security;
revoke all on public.ai_calls from anon, authenticated;

-- Counts one call. False once this person has used up the hour. Only people with a
-- seat or a staff account can ask, so an empty anonymous sign-in is not enough.
create function public.claim_ai_call() returns boolean
language plpgsql security definer set search_path = ''
as $$
declare used integer;
begin
  if private.my_student_id() is null and private.my_school_id() is null then
    raise exception 'Choose your name first.' using errcode = '42501';
  end if;
  delete from public.ai_calls where user_id = auth.uid() and hour < now() - interval '1 day';
  insert into public.ai_calls (user_id, hour) values (auth.uid(), date_trunc('hour', now()))
  on conflict (user_id, hour) do update set calls = public.ai_calls.calls + 1
  returning calls into used;
  return used <= 80;
end $$;
revoke execute on function public.claim_ai_call from public, anon;
grant execute on function public.claim_ai_call to authenticated;
