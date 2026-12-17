-- The school now starts at Grade 1. Widening the range keeps every row valid.
alter table public.classes drop constraint classes_grade_check;
alter table public.classes add constraint classes_grade_check check (grade between 1 and 12);
