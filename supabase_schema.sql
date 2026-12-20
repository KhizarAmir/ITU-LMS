-- ITU LMS: PostgreSQL schema, RLS, storage, and December 2026 seed data.
-- Run this entire script in Supabase SQL Editor as the project owner.
-- Browser clients must use only the public anon/publishable key; never expose service_role.
-- The user-specific seed block targets demo.student@itu.edu.pk. Create that Auth user first,
-- then re-run this script (the schema and seed statements are idempotent).

begin;

create extension if not exists pgcrypto;

-- Enums are created idempotently so the script can be re-run during setup.
do $$ begin
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid=t.typnamespace where n.nspname='public' and t.typname='user_role') then
    create type public.user_role as enum ('student','teacher','ta','admin');
  end if;
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid=t.typnamespace where n.nspname='public' and t.typname='staff_role') then
    create type public.staff_role as enum ('instructor','ta');
  end if;
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid=t.typnamespace where n.nspname='public' and t.typname='calendar_event_type') then
    create type public.calendar_event_type as enum ('exam','quiz','assignment','holiday','class');
  end if;
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid=t.typnamespace where n.nspname='public' and t.typname='submission_status') then
    create type public.submission_status as enum ('pending','submitted','late','graded');
  end if;
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid=t.typnamespace where n.nspname='public' and t.typname='attendance_status') then
    create type public.attendance_status as enum ('present','absent','late','excused');
  end if;
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid=t.typnamespace where n.nspname='public' and t.typname='source_scope') then
    create type public.source_scope as enum ('instructor','student');
  end if;
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid=t.typnamespace where n.nspname='public' and t.typname='study_source_type') then
    create type public.study_source_type as enum ('pdf','notes','link','text');
  end if;
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid=t.typnamespace where n.nspname='public' and t.typname='flashcard_status') then
    create type public.flashcard_status as enum ('learning','mastered');
  end if;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null default 'student',
  full_name text not null default '',
  roll_number text,
  program text,
  semester text,
  email text not null default '',
  avatar_initials text,
  phone text,
  bio text,
  cgpa numeric(3,2) check (cgpa is null or (cgpa >= 0 and cgpa <= 4)),
  term_gpa numeric(3,2) check (term_gpa is null or (term_gpa >= 0 and term_gpa <= 4)),
  attendance_warning_threshold numeric(5,2) not null default 75 check (attendance_warning_threshold > 0 and attendance_warning_threshold <= 100),
  notification_preferences jsonb not null default '{"shortAttendance":true,"assignmentDeadlines":true}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  credits smallint not null default 3 check (credits between 0 and 12),
  semester text not null default '',
  color_token text not null default 'indigo',
  icon_name text not null default 'book-open',
  syllabus_summary text not null default '',
  instructor_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.course_staff (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  full_name text not null,
  staff_role public.staff_role not null,
  email text not null,
  designation text not null default '',
  office_room text not null default '',
  office_hours text not null default '',
  lab_section text,
  created_at timestamptz not null default now(),
  unique (course_id, email, staff_role)
);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  unique (student_id, course_id)
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete cascade,
  title text not null,
  body text not null default '',
  priority text not null default 'normal' check (priority in ('low','normal','high')),
  posted_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null
);

create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete cascade,
  title text not null,
  event_type public.calendar_event_type not null,
  event_date date not null,
  event_time text not null default '',
  location text not null default '',
  description text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text not null default '',
  type text not null default 'Assignment' check (type in ('Assignment','Lab','Quiz','Midterm','Project','Exam','Other')),
  assigned_date date not null default current_date,
  due_date date not null,
  max_marks numeric(7,2) not null default 100 check (max_marks > 0),
  weight_percent numeric(5,2) not null default 0 check (weight_percent >= 0 and weight_percent <= 100),
  created_at timestamptz not null default now()
);

create table if not exists public.assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  submission_text text not null default '',
  submission_url text,
  file_path text,
  status public.submission_status not null default 'pending',
  obtained_marks numeric(7,2),
  feedback text,
  submitted_at timestamptz,
  graded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (assignment_id, student_id),
  check (obtained_marks is null or obtained_marks >= 0)
);

create table if not exists public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  session_date date not null,
  session_time text not null default '',
  topic text not null default '',
  created_at timestamptz not null default now(),
  unique (course_id, session_date, session_time, topic)
);

create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.attendance_sessions(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status public.attendance_status not null,
  recorded_at timestamptz not null default now(),
  unique (session_id, student_id)
);

create table if not exists public.clos (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  clo_code text not null,
  description text not null,
  bloom_level text not null default 'Apply' check (bloom_level in ('Remember','Understand','Apply','Analyze','Evaluate','Create')),
  target_percent numeric(5,2) not null default 60 check (target_percent > 0 and target_percent <= 100),
  created_at timestamptz not null default now(),
  unique (course_id, clo_code)
);

create table if not exists public.clo_assessments (
  id uuid primary key default gen_random_uuid(),
  clo_id uuid not null references public.clos(id) on delete cascade,
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  weight_percent numeric(5,2) not null default 100 check (weight_percent >= 0 and weight_percent <= 100),
  unique (clo_id, assignment_id)
);

create table if not exists public.study_sources (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  owner_id uuid references public.profiles(id) on delete cascade,
  source_scope public.source_scope not null,
  title text not null,
  source_type public.study_source_type not null,
  content_text text not null default '',
  storage_path text,
  external_url text,
  created_at timestamptz not null default now(),
  check ((source_scope = 'instructor' and owner_id is null) or (source_scope = 'student' and owner_id is not null)),
  check (external_url is null or external_url ~* '^https?://')
);

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  source_ids uuid[] not null default '{}'::uuid[],
  total_questions smallint not null check (total_questions between 1 and 100),
  correct_answers smallint not null check (correct_answers >= 0 and correct_answers <= total_questions),
  score_percent numeric(5,2) not null check (score_percent >= 0 and score_percent <= 100),
  details_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.flashcard_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  source_id uuid not null references public.study_sources(id) on delete cascade,
  card_key text not null,
  status public.flashcard_status not null default 'learning',
  updated_at timestamptz not null default now(),
  unique (student_id, source_id, card_key)
);

create table if not exists public.app_settings (
  setting_key text primary key,
  numeric_value numeric(7,2),
  text_value text,
  json_value jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null
);

-- Useful indexes for portal lookups and RLS predicates.
create unique index if not exists profiles_roll_number_unique on public.profiles (lower(roll_number)) where roll_number is not null and roll_number <> '';
create index if not exists course_staff_course_idx on public.course_staff(course_id);
create index if not exists course_staff_user_idx on public.course_staff(user_id) where user_id is not null;
create index if not exists enrollments_student_idx on public.enrollments(student_id, course_id);
create index if not exists announcements_course_posted_idx on public.announcements(course_id, posted_at desc);
create index if not exists calendar_events_course_date_idx on public.calendar_events(course_id, event_date);
create index if not exists assignments_course_due_idx on public.assignments(course_id, due_date);
create index if not exists submissions_student_idx on public.assignment_submissions(student_id, submitted_at desc);
create index if not exists attendance_sessions_course_date_idx on public.attendance_sessions(course_id, session_date desc);
create index if not exists attendance_records_student_idx on public.attendance_records(student_id, session_id);
create index if not exists clos_course_idx on public.clos(course_id);
create index if not exists study_sources_course_scope_idx on public.study_sources(course_id, source_scope, created_at desc);
create index if not exists study_sources_owner_idx on public.study_sources(owner_id) where owner_id is not null;
create index if not exists quiz_attempts_student_created_idx on public.quiz_attempts(student_id, created_at desc);
create index if not exists flashcard_progress_student_idx on public.flashcard_progress(student_id, source_id);

-- Server-side profile creation ignores any role submitted through Auth metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_roll text;
  v_initials text;
begin
  v_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(new.email, 'Student'), '@', 1));
  v_roll := nullif(trim(new.raw_user_meta_data ->> 'roll_number'), '');
  v_initials := upper(left(split_part(v_name, ' ', 1), 1) || case when position(' ' in trim(v_name)) > 0 then left(regexp_replace(trim(v_name), '^.*[[:space:]]', ''), 1) else '' end);
  insert into public.profiles (id, role, full_name, roll_number, program, semester, email, avatar_initials)
  values (new.id, 'student', v_name, v_roll, coalesce(new.raw_user_meta_data ->> 'program',''), coalesce(new.raw_user_meta_data ->> 'semester',''), coalesce(new.email,''), v_initials)
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_itu_lms on auth.users;
create trigger on_auth_user_created_itu_lms
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- A student may edit only display name, phone, bio, and notification preferences.
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and auth.uid() = old.id then
    if new.id is distinct from old.id
       or new.role is distinct from old.role
       or new.roll_number is distinct from old.roll_number
       or new.program is distinct from old.program
       or new.semester is distinct from old.semester
       or new.email is distinct from old.email
       or new.cgpa is distinct from old.cgpa
       or new.term_gpa is distinct from old.term_gpa
       or new.attendance_warning_threshold is distinct from old.attendance_warning_threshold
       or new.created_at is distinct from old.created_at then
      raise exception 'Only profile display name, phone, bio, and notification preferences may be changed by a student.' using errcode = '42501';
    end if;
    new.avatar_initials := upper(left(split_part(trim(new.full_name), ' ', 1), 1) || case when position(' ' in trim(new.full_name)) > 0 then left(regexp_replace(trim(new.full_name), '^.*[[:space:]]', ''), 1) else '' end);
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists protect_profile_fields_trigger on public.profiles;
create trigger protect_profile_fields_trigger
before update on public.profiles
for each row execute procedure public.protect_profile_fields();

-- Students cannot forge returned grades, feedback, graded timestamps, or ownership.
-- The database sets submission time/status from the actual due date.
create or replace function public.protect_submission_marks()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_due_date date;
begin
  if auth.uid() is not null and auth.uid() = new.student_id then
    if tg_op = 'INSERT' then
      if new.obtained_marks is not null or new.feedback is not null or new.graded_at is not null then
        raise exception 'Students cannot set marks, instructor feedback, or grading timestamps.' using errcode = '42501';
      end if;
    else
      if new.id is distinct from old.id
         or new.student_id is distinct from old.student_id
         or new.assignment_id is distinct from old.assignment_id
         or new.obtained_marks is distinct from old.obtained_marks
         or new.feedback is distinct from old.feedback
         or new.graded_at is distinct from old.graded_at then
        raise exception 'Students cannot change submission ownership or returned grading fields.' using errcode = '42501';
      end if;
      if old.status = 'graded' then
        raise exception 'A graded submission cannot be changed by a student.' using errcode = '42501';
      end if;
    end if;
    select due_date into v_due_date from public.assignments where id = new.assignment_id;
    if v_due_date is null then raise exception 'Assignment does not exist.' using errcode = '23503'; end if;
    new.status := case when current_date > v_due_date then 'late'::public.submission_status else 'submitted'::public.submission_status end;
    new.submitted_at := now();
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists protect_submission_marks_trigger on public.assignment_submissions;
create trigger protect_submission_marks_trigger
before insert or update on public.assignment_submissions
for each row execute procedure public.protect_submission_marks();

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists assignment_submissions_touch_updated_at on public.assignment_submissions;
create trigger assignment_submissions_touch_updated_at before update on public.assignment_submissions for each row execute procedure public.touch_updated_at();
drop trigger if exists flashcard_progress_touch_updated_at on public.flashcard_progress;
create trigger flashcard_progress_touch_updated_at before update on public.flashcard_progress for each row execute procedure public.touch_updated_at();
drop trigger if exists app_settings_touch_updated_at on public.app_settings;
create trigger app_settings_touch_updated_at before update on public.app_settings for each row execute procedure public.touch_updated_at();

-- RLS helper functions are SECURITY DEFINER to avoid recursive policy evaluation.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'::public.user_role)
$$;

create or replace function public.can_read_course(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_course_id is not null and (
    public.is_admin()
    or exists (select 1 from public.enrollments e where e.course_id = p_course_id and e.student_id = auth.uid())
    or exists (select 1 from public.courses c where c.id = p_course_id and c.instructor_id = auth.uid())
    or exists (select 1 from public.course_staff cs where cs.course_id = p_course_id and cs.user_id = auth.uid())
  )
$$;

create or replace function public.can_manage_course(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_course_id is not null and (
    public.is_admin()
    or exists (
      select 1 from public.courses c join public.profiles p on p.id = auth.uid()
      where c.id = p_course_id and c.instructor_id = auth.uid() and p.role = 'teacher'::public.user_role
    )
    or exists (
      select 1 from public.course_staff cs join public.profiles p on p.id = cs.user_id
      where cs.course_id = p_course_id and cs.user_id = auth.uid() and cs.staff_role = 'instructor'::public.staff_role and p.role in ('teacher'::public.user_role,'admin'::public.user_role)
    )
  )
$$;

-- Enable RLS on every application table.
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.course_staff enable row level security;
alter table public.enrollments enable row level security;
alter table public.announcements enable row level security;
alter table public.calendar_events enable row level security;
alter table public.assignments enable row level security;
alter table public.assignment_submissions enable row level security;
alter table public.attendance_sessions enable row level security;
alter table public.attendance_records enable row level security;
alter table public.clos enable row level security;
alter table public.clo_assessments enable row level security;
alter table public.study_sources enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.flashcard_progress enable row level security;
alter table public.app_settings enable row level security;

-- Drop known policies before recreating them so this setup can safely be re-run.
do $$ declare r record; begin
  for r in select schemaname, tablename, policyname from pg_policies where schemaname='public' and tablename in (
    'profiles','courses','course_staff','enrollments','announcements','calendar_events','assignments','assignment_submissions',
    'attendance_sessions','attendance_records','clos','clo_assessments','study_sources','quiz_attempts','flashcard_progress','app_settings'
  ) loop
    execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- Profiles: students read/update only themselves; triggers protect server-owned columns.
create policy profiles_select_self_or_admin on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy profiles_update_self_or_admin on public.profiles for update to authenticated using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- Course catalogue and course team are visible only to enrolled students, assigned staff, or admins.
create policy courses_select_enrolled_staff_admin on public.courses for select to authenticated using (public.can_read_course(id));
create policy courses_insert_manager on public.courses for insert to authenticated with check (public.is_admin());
create policy courses_update_manager on public.courses for update to authenticated using (public.can_manage_course(id)) with check (public.can_manage_course(id));
create policy courses_delete_admin on public.courses for delete to authenticated using (public.is_admin());

create policy course_staff_select_course_access on public.course_staff for select to authenticated using (public.can_read_course(course_id));
create policy course_staff_insert_manager on public.course_staff for insert to authenticated with check (public.can_manage_course(course_id));
create policy course_staff_update_manager on public.course_staff for update to authenticated using (public.can_manage_course(course_id)) with check (public.can_manage_course(course_id));
create policy course_staff_delete_manager on public.course_staff for delete to authenticated using (public.can_manage_course(course_id));

create policy enrollments_select_own_or_course_manager on public.enrollments for select to authenticated using (student_id = auth.uid() or public.can_manage_course(course_id) or public.is_admin());
create policy enrollments_insert_manager on public.enrollments for insert to authenticated with check (public.can_manage_course(course_id) or public.is_admin());
create policy enrollments_update_manager on public.enrollments for update to authenticated using (public.can_manage_course(course_id) or public.is_admin()) with check (public.can_manage_course(course_id) or public.is_admin());
create policy enrollments_delete_manager on public.enrollments for delete to authenticated using (public.can_manage_course(course_id) or public.is_admin());

-- Campus-wide announcements are visible to signed-in users. Course posts require course access.
create policy announcements_select_visible on public.announcements for select to authenticated using (course_id is null or public.can_read_course(course_id));
create policy announcements_insert_staff on public.announcements for insert to authenticated with check (
  (course_id is null and public.is_admin())
  or (course_id is not null and public.can_manage_course(course_id) and (created_by is null or created_by = auth.uid()))
);
create policy announcements_update_staff on public.announcements for update to authenticated using ((course_id is null and public.is_admin()) or (course_id is not null and public.can_manage_course(course_id))) with check ((course_id is null and public.is_admin()) or (course_id is not null and public.can_manage_course(course_id)));
create policy announcements_delete_staff on public.announcements for delete to authenticated using ((course_id is null and public.is_admin()) or (course_id is not null and public.can_manage_course(course_id)));

create policy calendar_events_select_visible on public.calendar_events for select to authenticated using (course_id is null or public.can_read_course(course_id));
create policy calendar_events_insert_staff on public.calendar_events for insert to authenticated with check ((course_id is null and public.is_admin()) or (course_id is not null and public.can_manage_course(course_id)));
create policy calendar_events_update_staff on public.calendar_events for update to authenticated using ((course_id is null and public.is_admin()) or (course_id is not null and public.can_manage_course(course_id))) with check ((course_id is null and public.is_admin()) or (course_id is not null and public.can_manage_course(course_id)));
create policy calendar_events_delete_staff on public.calendar_events for delete to authenticated using ((course_id is null and public.is_admin()) or (course_id is not null and public.can_manage_course(course_id)));

create policy assignments_select_course_access on public.assignments for select to authenticated using (public.can_read_course(course_id));
create policy assignments_insert_manager on public.assignments for insert to authenticated with check (public.can_manage_course(course_id));
create policy assignments_update_manager on public.assignments for update to authenticated using (public.can_manage_course(course_id)) with check (public.can_manage_course(course_id));
create policy assignments_delete_manager on public.assignments for delete to authenticated using (public.can_manage_course(course_id));

-- Students may read only their own submissions. Course teachers/admins can review work.
create policy submissions_select_own_or_teacher on public.assignment_submissions for select to authenticated using (
  student_id = auth.uid()
  or exists (select 1 from public.assignments a where a.id = assignment_id and public.can_manage_course(a.course_id))
  or public.is_admin()
);
create policy submissions_insert_own_enrolled on public.assignment_submissions for insert to authenticated with check (
  student_id = auth.uid()
  and exists (select 1 from public.assignments a where a.id = assignment_id and public.can_read_course(a.course_id))
);
create policy submissions_update_own_enrolled on public.assignment_submissions for update to authenticated using (
  student_id = auth.uid()
  and exists (select 1 from public.assignments a where a.id = assignment_id and public.can_read_course(a.course_id))
) with check (
  student_id = auth.uid()
  and exists (select 1 from public.assignments a where a.id = assignment_id and public.can_read_course(a.course_id))
);
create policy submissions_update_teacher on public.assignment_submissions for update to authenticated using (
  exists (select 1 from public.assignments a where a.id = assignment_id and public.can_manage_course(a.course_id))
) with check (
  exists (select 1 from public.assignments a where a.id = assignment_id and public.can_manage_course(a.course_id))
);
create policy submissions_delete_admin on public.assignment_submissions for delete to authenticated using (public.is_admin());

create policy attendance_sessions_select_course_access on public.attendance_sessions for select to authenticated using (public.can_read_course(course_id));
create policy attendance_sessions_insert_manager on public.attendance_sessions for insert to authenticated with check (public.can_manage_course(course_id));
create policy attendance_sessions_update_manager on public.attendance_sessions for update to authenticated using (public.can_manage_course(course_id)) with check (public.can_manage_course(course_id));
create policy attendance_sessions_delete_manager on public.attendance_sessions for delete to authenticated using (public.can_manage_course(course_id));

create policy attendance_records_select_own_or_teacher on public.attendance_records for select to authenticated using (
  student_id = auth.uid()
  or exists (select 1 from public.attendance_sessions s where s.id = session_id and public.can_manage_course(s.course_id))
  or public.is_admin()
);
create policy attendance_records_insert_manager on public.attendance_records for insert to authenticated with check (
  exists (select 1 from public.attendance_sessions s where s.id = session_id and public.can_manage_course(s.course_id))
);
create policy attendance_records_update_manager on public.attendance_records for update to authenticated using (
  exists (select 1 from public.attendance_sessions s where s.id = session_id and public.can_manage_course(s.course_id))
) with check (
  exists (select 1 from public.attendance_sessions s where s.id = session_id and public.can_manage_course(s.course_id))
);
create policy attendance_records_delete_manager on public.attendance_records for delete to authenticated using (
  exists (select 1 from public.attendance_sessions s where s.id = session_id and public.can_manage_course(s.course_id))
);

create policy clos_select_course_access on public.clos for select to authenticated using (public.can_read_course(course_id));
create policy clos_insert_manager on public.clos for insert to authenticated with check (public.can_manage_course(course_id));
create policy clos_update_manager on public.clos for update to authenticated using (public.can_manage_course(course_id)) with check (public.can_manage_course(course_id));
create policy clos_delete_manager on public.clos for delete to authenticated using (public.can_manage_course(course_id));

create policy clo_assessments_select_course_access on public.clo_assessments for select to authenticated using (
  exists (select 1 from public.clos c where c.id = clo_id and public.can_read_course(c.course_id))
);
create policy clo_assessments_insert_manager on public.clo_assessments for insert to authenticated with check (
  exists (select 1 from public.clos c where c.id = clo_id and public.can_manage_course(c.course_id))
);
create policy clo_assessments_update_manager on public.clo_assessments for update to authenticated using (
  exists (select 1 from public.clos c where c.id = clo_id and public.can_manage_course(c.course_id))
) with check (
  exists (select 1 from public.clos c where c.id = clo_id and public.can_manage_course(c.course_id))
);
create policy clo_assessments_delete_manager on public.clo_assessments for delete to authenticated using (
  exists (select 1 from public.clos c where c.id = clo_id and public.can_manage_course(c.course_id))
);

-- Instructors' sources are read-only to students. A student may CRUD only rows they own with student scope.
create policy study_sources_select_own_or_course on public.study_sources for select to authenticated using (
  (source_scope = 'student' and owner_id = auth.uid())
  or (source_scope = 'instructor' and public.can_read_course(course_id))
  or public.can_manage_course(course_id)
);
create policy study_sources_insert_student on public.study_sources for insert to authenticated with check (
  source_scope = 'student' and owner_id = auth.uid() and public.can_read_course(course_id)
);
create policy study_sources_update_student on public.study_sources for update to authenticated using (
  source_scope = 'student' and owner_id = auth.uid()
) with check (
  source_scope = 'student' and owner_id = auth.uid() and public.can_read_course(course_id)
);
create policy study_sources_delete_student on public.study_sources for delete to authenticated using (source_scope = 'student' and owner_id = auth.uid());
create policy study_sources_insert_instructor on public.study_sources for insert to authenticated with check (source_scope = 'instructor' and owner_id is null and public.can_manage_course(course_id));
create policy study_sources_update_instructor on public.study_sources for update to authenticated using (source_scope = 'instructor' and public.can_manage_course(course_id)) with check (source_scope = 'instructor' and owner_id is null and public.can_manage_course(course_id));
create policy study_sources_delete_instructor on public.study_sources for delete to authenticated using (source_scope = 'instructor' and public.can_manage_course(course_id));

create policy quiz_attempts_select_own on public.quiz_attempts for select to authenticated using (student_id = auth.uid() or public.is_admin());
create policy quiz_attempts_insert_own on public.quiz_attempts for insert to authenticated with check (student_id = auth.uid());
create policy quiz_attempts_update_own on public.quiz_attempts for update to authenticated using (student_id = auth.uid()) with check (student_id = auth.uid());
create policy quiz_attempts_delete_own on public.quiz_attempts for delete to authenticated using (student_id = auth.uid());

create policy flashcard_progress_select_own on public.flashcard_progress for select to authenticated using (student_id = auth.uid() or public.is_admin());
create policy flashcard_progress_insert_own on public.flashcard_progress for insert to authenticated with check (
  student_id = auth.uid() and exists (select 1 from public.study_sources s where s.id = source_id and (s.owner_id = auth.uid() or (s.source_scope = 'instructor' and public.can_read_course(s.course_id))))
);
create policy flashcard_progress_update_own on public.flashcard_progress for update to authenticated using (student_id = auth.uid()) with check (
  student_id = auth.uid() and exists (select 1 from public.study_sources s where s.id = source_id and (s.owner_id = auth.uid() or (s.source_scope = 'instructor' and public.can_read_course(s.course_id))))
);
create policy flashcard_progress_delete_own on public.flashcard_progress for delete to authenticated using (student_id = auth.uid());

create policy app_settings_select_authenticated on public.app_settings for select to authenticated using (true);
create policy app_settings_insert_admin on public.app_settings for insert to authenticated with check (public.is_admin());
create policy app_settings_update_admin on public.app_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy app_settings_delete_admin on public.app_settings for delete to authenticated using (public.is_admin());

-- Private Storage bucket. The first path segment for student files must be auth.uid().
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'itu-student-sources', 'itu-student-sources', false, 10485760,
  array['application/pdf','text/plain','text/markdown','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/octet-stream']
)
on conflict (id) do update set public = false, file_size_limit = 10485760,
  allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.safe_uuid(p_value text)
returns uuid
language plpgsql
immutable
strict
set search_path = public
as $$
begin
  return p_value::uuid;
exception when invalid_text_representation then
  return null;
end;
$$;

do $$ declare r record; begin
  for r in select policyname from pg_policies where schemaname='storage' and tablename='objects' and policyname in (
    'itu_student_storage_read','itu_student_storage_insert','itu_student_storage_update','itu_student_storage_delete','itu_instructor_storage_insert'
  ) loop execute format('drop policy if exists %I on storage.objects', r.policyname); end loop;
end $$;

create policy itu_student_storage_read on storage.objects for select to authenticated using (
  bucket_id = 'itu-student-sources' and (
    split_part(name,'/',1) = auth.uid()::text
    or (
      split_part(name,'/',1) = 'instructor'
      and split_part(name,'/',2) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      and public.can_read_course(public.safe_uuid(split_part(name,'/',2)))
    )
  )
);
create policy itu_student_storage_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'itu-student-sources' and split_part(name,'/',1) = auth.uid()::text
);
create policy itu_student_storage_update on storage.objects for update to authenticated using (
  bucket_id = 'itu-student-sources' and split_part(name,'/',1) = auth.uid()::text
) with check (
  bucket_id = 'itu-student-sources' and split_part(name,'/',1) = auth.uid()::text
);
create policy itu_student_storage_delete on storage.objects for delete to authenticated using (
  bucket_id = 'itu-student-sources' and split_part(name,'/',1) = auth.uid()::text
);
create policy itu_instructor_storage_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'itu-student-sources'
  and split_part(name,'/',1) = 'instructor'
  and split_part(name,'/',2) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  and public.can_manage_course(public.safe_uuid(split_part(name,'/',2)))
);

-- Global default for the smart short-attendance reminder. Per-profile thresholds may be set by an admin.
insert into public.app_settings (setting_key, numeric_value, text_value)
values ('attendance_threshold', 75, 'Minimum attendance percentage')
on conflict (setting_key) do update set numeric_value = excluded.numeric_value, text_value = excluded.text_value;

-- Fixed ITU course identifiers make the seed set stable and safe to re-run.
insert into public.courses (id, code, title, credits, semester, color_token, icon_name, syllabus_summary, instructor_id) values
('15000000-0000-4000-8000-000000000150','CS150','Introduction to Computer Science',3,'Fall 2026','indigo','code-xml','Problem solving, algorithms, programming fundamentals, data structures, complexity, and responsible computing.',null),
('10100000-0000-4000-8000-000000000101','MATH101','Calculus I',3,'Fall 2026','violet','sigma','Functions, limits, continuity, derivatives, applications of differentiation, and introductory integration.',null),
('10000000-0000-4000-8000-000000000100','IT100','Information Technology',3,'Fall 2026','teal','cpu','Computer architecture, operating systems, networks, cybersecurity foundations, and digital citizenship.',null),
('10101000-0000-4000-8000-000000000101','STAT101','Statistics I',3,'Fall 2026','blue','chart-column','Descriptive statistics, probability, sampling, estimation, confidence intervals, and hypothesis testing.',null),
('10102000-0000-4000-8000-000000000101','CHEM101','General Chemistry',3,'Fall 2026','emerald','flask','Atomic structure, bonding, stoichiometry, solutions, acids and bases, and chemical equilibrium.',null),
('10103000-0000-4000-8000-000000000101','ENG101','Academic English',3,'Fall 2026','purple','book-open','Academic reading, evidence-based writing, paragraph and essay structure, citation, and presentation skills.',null)
on conflict (id) do update set code=excluded.code, title=excluded.title, credits=excluded.credits, semester=excluded.semester, color_token=excluded.color_token, icon_name=excluded.icon_name, syllabus_summary=excluded.syllabus_summary;

insert into public.course_staff (id, course_id, full_name, staff_role, email, designation, office_room, office_hours, lab_section) values
('a0000001-0000-4000-8000-000000000001','15000000-0000-4000-8000-000000000150','Dr. Ayesha Siddiqui','instructor','ayesha.siddiqui@itu.edu.pk','Assistant Professor · Computer Science','Main Building, Room 214','Mon & Wed, 11:00 AM–1:00 PM',null),
('a0000002-0000-4000-8000-000000000002','15000000-0000-4000-8000-000000000150','Usman Tariq','ta','usman.tariq@itu.edu.pk','Graduate Teaching Assistant','Lab C-12','Tue, 2:00–4:00 PM','CS150-L1'),
('a0000003-0000-4000-8000-000000000003','10100000-0000-4000-8000-000000000101','Dr. Hamza Raza','instructor','hamza.raza@itu.edu.pk','Associate Professor · Mathematics','Main Building, Room 308','Tue & Thu, 10:00 AM–12:00 PM',null),
('a0000004-0000-4000-8000-000000000004','10100000-0000-4000-8000-000000000101','Mariam Ali','ta','mariam.ali@itu.edu.pk','Teaching Assistant · Mathematics','Academic Block, Room 106','Wed, 1:00–3:00 PM','MATH101-T1'),
('a0000005-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000100','Dr. Farhan Malik','instructor','farhan.malik@itu.edu.pk','Assistant Professor · Information Systems','Main Building, Room 125','Mon, 2:00–4:00 PM',null),
('a0000006-0000-4000-8000-000000000006','10000000-0000-4000-8000-000000000100','Zainab Noor','ta','zainab.noor@itu.edu.pk','Lab Teaching Assistant','IT Lab, Room 04','Thu, 12:00–2:00 PM','IT100-L1'),
('a0000007-0000-4000-8000-000000000007','10101000-0000-4000-8000-000000000101','Dr. Sana Qureshi','instructor','sana.qureshi@itu.edu.pk','Lecturer · Data Science','Main Building, Room 221','Tue, 11:00 AM–1:00 PM',null),
('a0000008-0000-4000-8000-000000000008','10101000-0000-4000-8000-000000000101','Ahmed Rauf','ta','ahmed.rauf@itu.edu.pk','Graduate Teaching Assistant','Data Lab, Room 09','Fri, 10:00 AM–12:00 PM','STAT101-T1'),
('a0000009-0000-4000-8000-000000000009','10102000-0000-4000-8000-000000000101','Dr. Bilal Ahmed','instructor','bilal.ahmed@itu.edu.pk','Assistant Professor · Chemistry','Science Block, Room 112','Mon & Wed, 9:00–11:00 AM',null),
('a0000010-0000-4000-8000-000000000010','10102000-0000-4000-8000-000000000101','Eman Khalid','ta','eman.khalid@itu.edu.pk','Chemistry Lab TA','Chemistry Lab, Room 02','Thu, 1:00–3:00 PM','CHEM101-L1'),
('a0000011-0000-4000-8000-000000000011','10103000-0000-4000-8000-000000000101','Ms. Hira Shah','instructor','hira.shah@itu.edu.pk','Lecturer · Academic English','Humanities Block, Room 017','Tue & Thu, 1:00–3:00 PM',null),
('a0000012-0000-4000-8000-000000000012','10103000-0000-4000-8000-000000000101','Saad Mahmood','ta','saad.mahmood@itu.edu.pk','Writing Centre Peer Tutor','Library, Writing Centre','Wed & Fri, 12:00–2:00 PM','ENG101-W1')
on conflict (id) do update set full_name=excluded.full_name, staff_role=excluded.staff_role, email=excluded.email, designation=excluded.designation, office_room=excluded.office_room, office_hours=excluded.office_hours, lab_section=excluded.lab_section;

insert into public.assignments (id,course_id,title,description,type,assigned_date,due_date,max_marks,weight_percent) values
('b0000001-0000-4000-8000-000000000001','15000000-0000-4000-8000-000000000150','Assignment 1','Design an algorithm that takes a list of integers and returns the second-largest distinct value. Explain your approach, prove its correctness with a short argument, and analyse its time and space complexity. Rubric: correctness 8, edge cases 4, complexity analysis 5, clarity 3.','Assignment','2026-12-08','2026-12-22',20,10),
('b0000002-0000-4000-8000-000000000002','15000000-0000-4000-8000-000000000150','Quiz 1 — Algorithms','Short quiz on algorithmic thinking, pseudocode, and asymptotic analysis.','Quiz','2026-11-24','2026-12-04',20,5),
('b0000003-0000-4000-8000-000000000003','15000000-0000-4000-8000-000000000150','Midterm Exam','Midterm assessment covering algorithms, control flow, functions, and introductory data structures. The examination is held in class.','Midterm','2026-12-01','2026-12-22',50,25),
('b0000004-0000-4000-8000-000000000004','10100000-0000-4000-8000-000000000101','Quiz 2 — Derivatives','Evaluate limits and derivatives; show all intermediate steps.','Quiz','2026-11-20','2026-12-02',20,5),
('b0000005-0000-4000-8000-000000000005','10100000-0000-4000-8000-000000000101','Problem Set 3','Solve the applications of derivatives and definite integrals. Include a labelled sketch for questions 2 and 4.','Assignment','2026-12-10','2026-12-25',25,10),
('b0000006-0000-4000-8000-000000000006','10100000-0000-4000-8000-000000000101','Midterm Exam','In-class midterm on limits, continuity, differentiation, and applications.','Midterm','2026-12-03','2026-12-23',50,25),
('b0000007-0000-4000-8000-000000000007','10000000-0000-4000-8000-000000000100','Computer Systems Practical','Document the operating system, hardware components, memory, and network configuration of your workstation.','Lab','2026-12-07','2026-12-18',30,15),
('b0000008-0000-4000-8000-000000000008','10000000-0000-4000-8000-000000000100','Quiz 1 — Networks','Quiz covering network devices, IP addresses, and common protocols.','Quiz','2026-11-28','2026-12-10',20,5),
('b0000009-0000-4000-8000-000000000009','10101000-0000-4000-8000-000000000101','Data Analysis Report','Summarise the supplied sample dataset using appropriate descriptive statistics, two visualisations, and a short interpretation.','Assignment','2026-12-05','2026-12-23',25,10),
('b0000010-0000-4000-8000-000000000010','10101000-0000-4000-8000-000000000101','Quiz 1 — Probability','Probability rules, conditional probability, and random variables.','Quiz','2026-11-19','2026-12-01',20,5),
('b0000011-0000-4000-8000-000000000011','10102000-0000-4000-8000-000000000101','Lab Report','Prepare a concise report for the acid-base titration practical. Include the balanced equation, data table, sample calculation, and uncertainty discussion.','Lab','2026-12-09','2026-12-24',25,15),
('b0000012-0000-4000-8000-000000000012','10102000-0000-4000-8000-000000000101','Quiz 1 — Chemical Bonding','Questions on atomic structure, valence electrons, and chemical bonding.','Quiz','2026-11-25','2026-12-05',20,5),
('b0000013-0000-4000-8000-000000000013','10103000-0000-4000-8000-000000000101','Essay Draft','Submit a 700–900 word evidence-based academic essay. Include a clear thesis, topic sentences, at least three credible sources, and consistent in-text citations.','Assignment','2026-12-09','2026-12-24',30,15),
('b0000014-0000-4000-8000-000000000014','10103000-0000-4000-8000-000000000101','Reading Response','Respond to the assigned reading by identifying its central claim and evaluating one piece of evidence.','Quiz','2026-11-21','2026-12-03',20,5)
on conflict (id) do update set course_id=excluded.course_id,title=excluded.title,description=excluded.description,type=excluded.type,assigned_date=excluded.assigned_date,due_date=excluded.due_date,max_marks=excluded.max_marks,weight_percent=excluded.weight_percent;

insert into public.announcements (id,course_id,title,body,priority,posted_at) values
('c0000001-0000-4000-8000-000000000001',null,'Midterm exams will be held from 22nd December – 26th December. Good luck!','Please review the examination timetable on the Academic Calendar. Arrive at least 15 minutes before your scheduled examination and bring your university ID card.','high','2026-12-16 10:00:00+05'),
('c0000002-0000-4000-8000-000000000002','10102000-0000-4000-8000-000000000101','Chemistry laboratory safety reminder','Closed-toe shoes and a lab coat are required for every practical session. Make-up lab requests should be sent to the course instructor before the end of the week.','normal','2026-12-15 13:30:00+05'),
('c0000003-0000-4000-8000-000000000003',null,'Extended library hours during examinations','The Learning Resource Centre will remain open until 10:00 PM from 20–26 December. Quiet study rooms can be booked through the library desk.','normal','2026-12-14 09:00:00+05'),
('c0000004-0000-4000-8000-000000000004','15000000-0000-4000-8000-000000000150','CS150 Assignment 1 submission guidance','Submit your pseudocode and complexity explanation together. A single PDF is preferred; make sure your roll number appears on the first page.','normal','2026-12-12 12:00:00+05')
on conflict (id) do update set course_id=excluded.course_id,title=excluded.title,body=excluded.body,priority=excluded.priority,posted_at=excluded.posted_at;

insert into public.calendar_events (id,course_id,title,event_type,event_date,event_time,location,description) values
('d0000001-0000-4000-8000-000000000001','15000000-0000-4000-8000-000000000150','Midterm Exams (CS150)','exam','2026-12-22','10:00 AM','Exam Hall A','CS150 midterm examination.'),
('d0000002-0000-4000-8000-000000000002','10100000-0000-4000-8000-000000000101','Quiz Deadline (MATH101)','quiz','2026-12-25','11:59 PM','LMS','Problem Set 3 submission deadline.'),
('d0000003-0000-4000-8000-000000000003','10102000-0000-4000-8000-000000000101','Lab Report Due (CHEM101)','assignment','2026-12-24','11:59 PM','LMS','Upload the acid-base titration report.'),
('d0000004-0000-4000-8000-000000000004',null,'Midterm examination week','exam','2026-12-26','','Campus','Final day of the December midterm examination window.'),
('d0000005-0000-4000-8000-000000000005',null,'Winter recess begins','holiday','2026-12-31','','Campus','Winter recess begins after the last scheduled academic activity.'),
('d0000006-0000-4000-8000-000000000006',null,'Spring semester advising opens','class','2027-01-05','9:00 AM','Student Affairs','Academic advising appointments open for the upcoming term.')
on conflict (id) do update set course_id=excluded.course_id,title=excluded.title,event_type=excluded.event_type,event_date=excluded.event_date,event_time=excluded.event_time,location=excluded.location,description=excluded.description;

insert into public.clos (id,course_id,clo_code,description,bloom_level,target_percent) values
('e1500001-0000-4000-8000-000000000001','15000000-0000-4000-8000-000000000150','CLO-1','Apply algorithms to solve computational problems.','Apply',60),
('e1500002-0000-4000-8000-000000000002','15000000-0000-4000-8000-000000000150','CLO-2','Explain core programming and data-structure concepts.','Understand',60),
('e1500003-0000-4000-8000-000000000003','15000000-0000-4000-8000-000000000150','CLO-3','Analyse time and space complexity.','Analyze',60),
('e1500004-0000-4000-8000-000000000004','15000000-0000-4000-8000-000000000150','CLO-4','Design a clear, testable solution.','Create',60),
('e1010001-0000-4000-8000-000000000001','10100000-0000-4000-8000-000000000101','CLO-1','Evaluate limits and determine continuity.','Understand',60),
('e1010002-0000-4000-8000-000000000002','10100000-0000-4000-8000-000000000101','CLO-2','Differentiate functions using core rules.','Apply',60),
('e1010003-0000-4000-8000-000000000003','10100000-0000-4000-8000-000000000101','CLO-3','Apply derivatives to optimisation problems.','Apply',60),
('e1010004-0000-4000-8000-000000000004','10100000-0000-4000-8000-000000000101','CLO-4','Interpret definite integrals geometrically.','Analyze',60),
('e1000001-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000100','CLO-1','Identify major computer components and their roles.','Remember',60),
('e1000002-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000100','CLO-2','Explain operating-system and memory concepts.','Understand',60),
('e1000003-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000100','CLO-3','Apply safe and effective network practices.','Apply',60),
('e1000004-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000100','CLO-4','Evaluate information technology choices.','Evaluate',60),
('e1010101-0000-4000-8000-000000000001','10101000-0000-4000-8000-000000000101','CLO-1','Summarise a dataset with suitable descriptive statistics.','Remember',60),
('e1010102-0000-4000-8000-000000000002','10101000-0000-4000-8000-000000000101','CLO-2','Interpret probability models and distributions.','Understand',60),
('e1010103-0000-4000-8000-000000000003','10101000-0000-4000-8000-000000000101','CLO-3','Apply sampling and estimation methods.','Apply',60),
('e1010104-0000-4000-8000-000000000004','10101000-0000-4000-8000-000000000101','CLO-4','Analyse findings and communicate uncertainty.','Analyze',60),
('e1010201-0000-4000-8000-000000000001','10102000-0000-4000-8000-000000000101','CLO-1','Describe atomic structure and periodic trends.','Remember',60),
('e1010202-0000-4000-8000-000000000002','10102000-0000-4000-8000-000000000101','CLO-2','Explain bonding and molecular interactions.','Understand',60),
('e1010203-0000-4000-8000-000000000003','10102000-0000-4000-8000-000000000101','CLO-3','Apply stoichiometry to chemical calculations.','Apply',60),
('e1010204-0000-4000-8000-000000000004','10102000-0000-4000-8000-000000000101','CLO-4','Interpret experimental evidence and uncertainty.','Analyze',60),
('e1010301-0000-4000-8000-000000000001','10103000-0000-4000-8000-000000000101','CLO-1','Identify claims, evidence, and purpose in academic texts.','Understand',60),
('e1010302-0000-4000-8000-000000000002','10103000-0000-4000-8000-000000000101','CLO-2','Develop a clear thesis and paragraph structure.','Apply',60),
('e1010303-0000-4000-8000-000000000003','10103000-0000-4000-8000-000000000101','CLO-3','Integrate sources using appropriate citation.','Apply',60),
('e1010304-0000-4000-8000-000000000004','10103000-0000-4000-8000-000000000101','CLO-4','Revise writing for coherence and audience.','Evaluate',60)
on conflict (id) do update set course_id=excluded.course_id,clo_code=excluded.clo_code,description=excluded.description,bloom_level=excluded.bloom_level,target_percent=excluded.target_percent;

insert into public.clo_assessments (id,clo_id,assignment_id,weight_percent) values
('f0000001-0000-4000-8000-000000000001','e1500001-0000-4000-8000-000000000001','b0000001-0000-4000-8000-000000000001',65),
('f0000002-0000-4000-8000-000000000002','e1500001-0000-4000-8000-000000000001','b0000003-0000-4000-8000-000000000003',35),
('f0000003-0000-4000-8000-000000000003','e1500002-0000-4000-8000-000000000002','b0000002-0000-4000-8000-000000000002',50),
('f0000004-0000-4000-8000-000000000004','e1500002-0000-4000-8000-000000000002','b0000003-0000-4000-8000-000000000003',50),
('f0000005-0000-4000-8000-000000000005','e1500003-0000-4000-8000-000000000003','b0000001-0000-4000-8000-000000000001',100),
('f0000006-0000-4000-8000-000000000006','e1500004-0000-4000-8000-000000000004','b0000001-0000-4000-8000-000000000001',100),
('f0000007-0000-4000-8000-000000000007','e1010001-0000-4000-8000-000000000001','b0000004-0000-4000-8000-000000000004',50),
('f0000008-0000-4000-8000-000000000008','e1010001-0000-4000-8000-000000000001','b0000006-0000-4000-8000-000000000006',50),
('f0000009-0000-4000-8000-000000000009','e1010002-0000-4000-8000-000000000002','b0000004-0000-4000-8000-000000000004',100),
('f0000010-0000-4000-8000-000000000010','e1010003-0000-4000-8000-000000000003','b0000005-0000-4000-8000-000000000005',100),
('f0000011-0000-4000-8000-000000000011','e1010004-0000-4000-8000-000000000004','b0000005-0000-4000-8000-000000000005',50),
('f0000012-0000-4000-8000-000000000012','e1010004-0000-4000-8000-000000000004','b0000006-0000-4000-8000-000000000006',50),
('f0000013-0000-4000-8000-000000000013','e1000001-0000-4000-8000-000000000001','b0000007-0000-4000-8000-000000000007',70),
('f0000014-0000-4000-8000-000000000014','e1000001-0000-4000-8000-000000000001','b0000008-0000-4000-8000-000000000008',30),
('f0000015-0000-4000-8000-000000000015','e1000002-0000-4000-8000-000000000002','b0000007-0000-4000-8000-000000000007',50),
('f0000016-0000-4000-8000-000000000016','e1000002-0000-4000-8000-000000000002','b0000008-0000-4000-8000-000000000008',50),
('f0000017-0000-4000-8000-000000000017','e1000003-0000-4000-8000-000000000003','b0000007-0000-4000-8000-000000000007',100),
('f0000018-0000-4000-8000-000000000018','e1000004-0000-4000-8000-000000000004','b0000008-0000-4000-8000-000000000008',100),
('f0000019-0000-4000-8000-000000000019','e1010101-0000-4000-8000-000000000001','b0000009-0000-4000-8000-000000000009',70),
('f0000020-0000-4000-8000-000000000020','e1010101-0000-4000-8000-000000000001','b0000010-0000-4000-8000-000000000010',30),
('f0000021-0000-4000-8000-000000000021','e1010102-0000-4000-8000-000000000002','b0000010-0000-4000-8000-000000000010',100),
('f0000022-0000-4000-8000-000000000022','e1010103-0000-4000-8000-000000000003','b0000009-0000-4000-8000-000000000009',100),
('f0000023-0000-4000-8000-000000000023','e1010104-0000-4000-8000-000000000004','b0000009-0000-4000-8000-000000000009',100),
('f0000024-0000-4000-8000-000000000024','e1010201-0000-4000-8000-000000000001','b0000012-0000-4000-8000-000000000012',100),
('f0000025-0000-4000-8000-000000000025','e1010202-0000-4000-8000-000000000002','b0000012-0000-4000-8000-000000000012',60),
('f0000026-0000-4000-8000-000000000026','e1010202-0000-4000-8000-000000000002','b0000011-0000-4000-8000-000000000011',40),
('f0000027-0000-4000-8000-000000000027','e1010203-0000-4000-8000-000000000003','b0000011-0000-4000-8000-000000000011',100),
('f0000028-0000-4000-8000-000000000028','e1010204-0000-4000-8000-000000000004','b0000011-0000-4000-8000-000000000011',100),
('f0000029-0000-4000-8000-000000000029','e1010301-0000-4000-8000-000000000001','b0000014-0000-4000-8000-000000000014',100),
('f0000030-0000-4000-8000-000000000030','e1010302-0000-4000-8000-000000000002','b0000013-0000-4000-8000-000000000013',100),
('f0000031-0000-4000-8000-000000000031','e1010303-0000-4000-8000-000000000003','b0000013-0000-4000-8000-000000000013',100),
('f0000032-0000-4000-8000-000000000032','e1010304-0000-4000-8000-000000000004','b0000013-0000-4000-8000-000000000013',100)
on conflict (id) do update set clo_id=excluded.clo_id,assignment_id=excluded.assignment_id,weight_percent=excluded.weight_percent;

-- Instructor lecture texts are rich enough for the local keyword/sentence study generator.
insert into public.study_sources (id,course_id,owner_id,source_scope,title,source_type,content_text,created_at) values
('90000001-0000-4000-8000-000000000001','15000000-0000-4000-8000-000000000150',null,'instructor','Lecture 08 — Algorithms & Data Structures','notes',$cs$An algorithm is a finite, ordered set of unambiguous instructions used to solve a problem. A data structure is a way of organizing and storing data so it can be accessed and modified efficiently. A stack follows the Last In, First Out principle, so the most recently inserted item is removed first. A queue follows the First In, First Out principle, so the earliest inserted item is removed first. Big O notation describes how an algorithm’s time or space requirements grow as input size increases. Binary search repeatedly halves a sorted search interval and runs in logarithmic time. A linked list stores elements in nodes connected by references, and each node contains data plus a link to the next node. A hash table maps keys to values using a hash function and handles collisions with a defined strategy.$cs$,'2026-12-10 09:00:00+05'),
('90000002-0000-4000-8000-000000000002','10100000-0000-4000-8000-000000000101',null,'instructor','Lecture 10 — Derivatives and Integrals','pdf',$math$A derivative measures the instantaneous rate of change of a function with respect to its input. The chain rule differentiates a composite function by multiplying the derivative of the outer function by the derivative of the inner function. A definite integral represents signed area under a curve over a specified interval. The fundamental theorem of calculus connects differentiation and integration. A limit describes the value a function approaches as its input approaches a given point. The product rule finds the derivative of a product by differentiating the first factor and multiplying by the second, then adding the first factor times the derivative of the second. A critical point occurs where the derivative is zero or does not exist.$math$,'2026-12-09 10:30:00+05'),
('90000003-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000100',null,'instructor','IT Foundations — Systems & Networks','notes',$it$An operating system manages computer hardware and provides services for applications. The CPU executes instructions and coordinates processing tasks. RAM is volatile memory that temporarily stores data and programs in use. A network protocol is a set of rules that allows devices to exchange data. An IP address identifies a device interface on an Internet Protocol network. A router forwards packets between different networks using addressing information. Multi-factor authentication uses two or more independent verification factors to protect an account. Encryption transforms readable data into a form that can only be read with the appropriate key.$it$,'2026-12-08 11:00:00+05'),
('90000004-0000-4000-8000-000000000004','10101000-0000-4000-8000-000000000101',null,'instructor','Statistics — Sampling & Estimation','pdf',$stat$A population is the complete set of individuals or observations of interest. A sample is a subset selected from a population to draw conclusions. The mean is the arithmetic average obtained by dividing the sum by the number of observations. Standard deviation measures the typical spread of observations around the mean. A confidence interval gives a range of plausible values for a population parameter. A random sample gives each member of the population a known chance of selection. A p-value is the probability, under a specified null hypothesis, of observing results at least as extreme as those obtained.$stat$,'2026-12-07 08:30:00+05'),
('90000005-0000-4000-8000-000000000005','10102000-0000-4000-8000-000000000101',null,'instructor','General Chemistry — Atoms & Bonding','notes',$chem$An atom is the smallest unit of an element that retains that element’s chemical properties. A covalent bond forms when atoms share one or more pairs of electrons. An ionic bond is the electrostatic attraction between oppositely charged ions. Molarity is the number of moles of solute per litre of solution. An acid donates protons, while a base accepts protons according to the Brønsted–Lowry model. Electronegativity describes how strongly an atom attracts shared electrons in a chemical bond. A catalyst increases the rate of a chemical reaction without being consumed by the reaction.$chem$,'2026-12-06 12:30:00+05'),
('90000006-0000-4000-8000-000000000006','10103000-0000-4000-8000-000000000101',null,'instructor','Academic Writing — Claims & Evidence','notes',$eng$A thesis statement expresses the central claim an academic essay will support. A topic sentence introduces the main idea of a paragraph. Coherence is the logical connection among ideas in a piece of writing. A paraphrase restates a source’s idea in new wording while preserving its meaning. A primary source provides direct, first-hand evidence about a subject. A counterargument presents a reasonable opposing position that a writer can address with evidence. A citation acknowledges the source of borrowed ideas, quotations, or data.$eng$,'2026-12-05 09:30:00+05')
on conflict (id) do update set course_id=excluded.course_id,title=excluded.title,source_type=excluded.source_type,content_text=excluded.content_text,created_at=excluded.created_at;

-- Seed the sessions for the exact demo attendance pattern (72 class sessions total).
with course_plan(course_id, session_count) as (
  values
  ('15000000-0000-4000-8000-000000000150'::uuid,13),
  ('10100000-0000-4000-8000-000000000101'::uuid,11),
  ('10000000-0000-4000-8000-000000000100'::uuid,12),
  ('10101000-0000-4000-8000-000000000101'::uuid,10),
  ('10102000-0000-4000-8000-000000000101'::uuid,13),
  ('10103000-0000-4000-8000-000000000101'::uuid,13)
), session_dates(session_date, ordinal) as (
  select d::date, ord::integer
  from unnest(array['2026-10-05','2026-10-12','2026-10-19','2026-10-26','2026-11-02','2026-11-09','2026-11-16','2026-11-23','2026-11-30','2026-12-02','2026-12-07','2026-12-14','2026-12-18']::text[]) with ordinality as x(d,ord)
), topics(ordinal, topic) as (
  values (1,'Foundations and course orientation'),(2,'Problem-solving practice'),(3,'Core concepts and examples'),(4,'Applied workshop'),(5,'Review and discussion'),(6,'Guided practice'),(7,'Course concepts in context'),(8,'Laboratory or tutorial session'),(9,'Assessment preparation'),(10,'Case study'),(11,'Collaborative exercise'),(12,'Feedback and revision'),(13,'December review')
)
insert into public.attendance_sessions (id,course_id,session_date,session_time,topic)
select md5(cp.course_id::text || '|' || sd.session_date::text)::uuid, cp.course_id, sd.session_date,
       case when sd.ordinal % 2 = 0 then '11:00 AM' else '9:30 AM' end, topics.topic
from course_plan cp
join session_dates sd on sd.ordinal <= cp.session_count
join topics on topics.ordinal = sd.ordinal
on conflict (id) do update set course_id=excluded.course_id,session_date=excluded.session_date,session_time=excluded.session_time,topic=excluded.topic;

-- Student-specific demo data is optional and is attached only to the deliberately named demo account.
-- This gives the Supabase-connected demo the same enrolled courses, attendance risk, and returned marks.
do $$
declare
  v_student uuid;
  v_plan record;
  v_session record;
  v_status text;
  v_statuses text[];
begin
  select id into v_student from auth.users where lower(email) = 'demo.student@itu.edu.pk' order by created_at asc limit 1;
  if v_student is not null then
    update public.profiles
       set full_name='Muhammad Khizar', roll_number='BSCS-2026-042', program='BS Computer Science', semester='Semester 1',
           email='demo.student@itu.edu.pk', cgpa=3.74, term_gpa=3.82,
           attendance_warning_threshold=75,
           notification_preferences='{"shortAttendance":true,"assignmentDeadlines":true}'::jsonb
     where id=v_student;

    insert into public.enrollments (student_id,course_id) values
      (v_student,'15000000-0000-4000-8000-000000000150'),
      (v_student,'10100000-0000-4000-8000-000000000101'),
      (v_student,'10000000-0000-4000-8000-000000000100'),
      (v_student,'10101000-0000-4000-8000-000000000101'),
      (v_student,'10102000-0000-4000-8000-000000000101'),
      (v_student,'10103000-0000-4000-8000-000000000101')
    on conflict (student_id,course_id) do nothing;

    insert into public.assignment_submissions (id,assignment_id,student_id,submission_text,status,obtained_marks,feedback,submitted_at,graded_at) values
      ('b1000002-0000-4000-8000-000000000002','b0000002-0000-4000-8000-000000000002',v_student,'Completed quiz attempt.','graded',17,'Strong reasoning and clear pseudocode. Review the distinction between worst-case and average-case complexity.','2026-12-04 14:30:00+05','2026-12-08 12:00:00+05'),
      ('b1000004-0000-4000-8000-000000000004','b0000004-0000-4000-8000-000000000004',v_student,'Completed quiz attempt.','graded',18,'Excellent application of the chain rule. Check the notation on question 4.','2026-12-02 15:00:00+05','2026-12-06 10:00:00+05'),
      ('b1000006-0000-4000-8000-000000000006','b0000006-0000-4000-8000-000000000006',v_student,'Midterm completed in class.','submitted',null,null,'2026-12-20 11:00:00+05',null),
      ('b1000007-0000-4000-8000-000000000007','b0000007-0000-4000-8000-000000000007',v_student,'System inventory and practical report submitted.','graded',26,'Good system inventory and clear evidence. Add a brief note about network security settings next time.','2026-12-18 16:00:00+05','2026-12-20 10:00:00+05'),
      ('b1000008-0000-4000-8000-000000000008','b0000008-0000-4000-8000-000000000008',v_student,'Completed quiz attempt.','graded',16,'Good understanding of IP addressing. Revisit the difference between a router and a switch.','2026-12-10 10:00:00+05','2026-12-12 13:00:00+05'),
      ('b1000010-0000-4000-8000-000000000010','b0000010-0000-4000-8000-000000000010',v_student,'Completed quiz attempt.','graded',15,'Review conditional probability and show event definitions before calculating.','2026-12-01 12:00:00+05','2026-12-04 10:00:00+05'),
      ('b1000012-0000-4000-8000-000000000012','b0000012-0000-4000-8000-000000000012',v_student,'Completed quiz attempt.','graded',13,'Review electronegativity and the difference between ionic and covalent bonding.','2026-12-05 12:00:00+05','2026-12-08 10:00:00+05'),
      ('b1000014-0000-4000-8000-000000000014','b0000014-0000-4000-8000-000000000014',v_student,'Reading response submitted.','graded',18,'Thoughtful response with strong evidence. Tighten the final paragraph for concision.','2026-12-03 15:00:00+05','2026-12-06 11:00:00+05')
    on conflict (assignment_id,student_id) do update set submission_text=excluded.submission_text,status=excluded.status,obtained_marks=excluded.obtained_marks,feedback=excluded.feedback,submitted_at=excluded.submitted_at,graded_at=excluded.graded_at;

    for v_plan in
      select * from (values
        ('15000000-0000-4000-8000-000000000150'::uuid, array['present','present','present','present','absent','present','late','present','present','absent','present','present','present']::text[]),
        ('10100000-0000-4000-8000-000000000101'::uuid, array['present','present','absent','present','present','present','excused','present','present','present','present']::text[]),
        ('10000000-0000-4000-8000-000000000100'::uuid, array['present','present','present','present','present','late','present','present','absent','present','present','present']::text[]),
        ('10101000-0000-4000-8000-000000000101'::uuid, array['present','present','absent','present','present','present','absent','present','present','present']::text[]),
        ('10102000-0000-4000-8000-000000000101'::uuid, array['present','present','absent','present','late','absent','present','present','excused','absent','present','present','present']::text[]),
        ('10103000-0000-4000-8000-000000000101'::uuid, array['present','present','present','absent','present','present','present','late','present','absent','present','present','present']::text[])
      ) as plans(course_id,statuses)
    loop
      for v_session in
        select s.id, row_number() over (order by s.session_date, s.id)::integer as ordinal
          from public.attendance_sessions s where s.course_id=v_plan.course_id order by s.session_date, s.id
      loop
        v_status := v_plan.statuses[v_session.ordinal];
        if v_status is not null then
          insert into public.attendance_records (id,session_id,student_id,status)
          values (md5(v_student::text || '|' || v_session.id::text)::uuid,v_session.id,v_student,v_status::public.attendance_status)
          on conflict (session_id,student_id) do update set status=excluded.status;
        end if;
      end loop;
    end loop;
  end if;
end $$;

commit;

-- Security sanity checks after setup:
-- 1) In the browser, confirm profiles.role is student and try no service_role key.
-- 2) With a student JWT, selecting another student's profile/submission must return no rows.
-- 3) Updating profiles.role/roll_number or assignment_submissions.obtained_marks/feedback must raise 42501.
-- 4) Student INSERT/UPDATE/DELETE against attendance_records, courses, clos, announcements, and instructor sources must be denied.
