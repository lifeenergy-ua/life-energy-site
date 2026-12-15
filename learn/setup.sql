-- =====================================================================
-- LIFE ENERGY · НАВЧАЛЬНА ПЛАТФОРМА — БАЗА ДАНИХ (Supabase)
-- Вставте весь цей файл у Supabase → SQL Editor → Run. Один раз.
-- Повторний запуск безпечний: нічого не видаляє.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- Учні ----------
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text,
  name       text,
  contact    text,
  is_admin   boolean not null default false,
  created_at timestamptz not null default now(),
  last_seen  timestamptz
);

-- Профіль створюється автоматично під час реєстрації
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name, contact)
  values (new.id, new.email,
          coalesce(new.raw_user_meta_data->>'name', ''),
          coalesce(new.raw_user_meta_data->>'contact', ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

-- ---------- Коди доступу ----------
create table if not exists public.access_codes (
  id         bigserial primary key,
  code_hash  text not null unique,
  code_hint  text,                       -- перші символи коду, щоб адмін упізнав
  courses    text[] not null,
  note       text,
  max_uses   int,                        -- null = без обмежень
  uses       int not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.enrollments (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  course_id  text not null,
  code_id    bigint references public.access_codes(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, course_id)
);

create or replace function public.is_enrolled(p_course text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.enrollments where user_id = auth.uid() and course_id = p_course)
$$;

-- Активація коду учнем. Повертає список відкритих курсів або null, якщо код невірний.
create or replace function public.redeem_code(p_code text)
returns text[] language plpgsql security definer set search_path = public, extensions as $$
declare
  h text := encode(digest('le-lms:' || upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g')), 'sha256'), 'hex');
  r public.access_codes;
  missing int;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select * into r from public.access_codes where code_hash = h and active for update;
  if not found then return null; end if;
  select count(*) into missing from unnest(r.courses) c
    where not exists (select 1 from public.enrollments e where e.user_id = auth.uid() and e.course_id = c);
  if missing = 0 then return r.courses; end if;            -- уже відкрито, код не витрачаємо
  if r.max_uses is not null and r.uses >= r.max_uses then raise exception 'code_used_up'; end if;
  insert into public.enrollments (user_id, course_id, code_id)
    select auth.uid(), c, r.id from unnest(r.courses) c on conflict do nothing;
  update public.access_codes set uses = uses + 1 where id = r.id;
  return r.courses;
end $$;

-- ---------- Навчання ----------
create table if not exists public.progress (
  user_id   uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  course_id text not null,
  lesson_id text not null,
  done_at   timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table if not exists public.homework (
  user_id      uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  course_id    text not null,
  lesson_id    text not null,
  lesson_title text,
  answer       text not null,
  sent_at      timestamptz not null default now(),
  feedback     text,
  feedback_at  timestamptz,
  primary key (user_id, lesson_id)
);

create table if not exists public.quiz_results (
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  course_id  text not null,
  lesson_id  text not null,
  score      int not null,
  total      int not null,
  passed     boolean not null,
  answers    jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table if not exists public.certificates (
  user_id   uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  course_id text not null,
  number    text not null unique,
  issued_at timestamptz not null default now(),
  primary key (user_id, course_id)
);

-- Посилання на відео: бачать лише учні, яким відкрито курс
create table if not exists public.lesson_videos (
  lesson_id  text primary key,
  course_id  text not null,
  url        text not null,
  updated_at timestamptz not null default now()
);

-- Відповідь куратора на домашнє завдання (лише адмін)
create or replace function public.set_feedback(p_user uuid, p_lesson text, p_feedback text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.homework set feedback = nullif(trim(p_feedback), ''), feedback_at = now()
   where user_id = p_user and lesson_id = p_lesson;
end $$;

create or replace function public.touch_last_seen()
returns void language sql security definer set search_path = public as $$
  update public.profiles set last_seen = now() where id = auth.uid()
$$;

-- ---------- Права доступу (Row Level Security) ----------
alter table public.profiles      enable row level security;
alter table public.access_codes  enable row level security;
alter table public.enrollments   enable row level security;
alter table public.progress      enable row level security;
alter table public.homework      enable row level security;
alter table public.quiz_results  enable row level security;
alter table public.certificates  enable row level security;
alter table public.lesson_videos enable row level security;

revoke all on public.profiles, public.access_codes, public.enrollments, public.progress,
              public.homework, public.quiz_results, public.certificates, public.lesson_videos from anon;
grant select, insert, update, delete on public.access_codes, public.enrollments, public.progress,
              public.quiz_results, public.certificates, public.lesson_videos to authenticated;
grant usage, select on sequence public.access_codes_id_seq to authenticated;
-- Учень може змінити лише ім'я та контакт, не is_admin
revoke all on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant update (name, contact) on public.profiles to authenticated;
-- Учень не може сам собі написати «відповідь куратора»
revoke all on public.homework from authenticated;
grant select on public.homework to authenticated;
grant insert (user_id, course_id, lesson_id, lesson_title, answer, sent_at) on public.homework to authenticated;
grant update (course_id, lesson_id, lesson_title, answer, sent_at) on public.homework to authenticated;

revoke execute on function public.redeem_code(text), public.set_feedback(uuid, text, text),
                        public.touch_last_seen(), public.is_admin(), public.is_enrolled(text) from public, anon;
grant execute on function public.redeem_code(text), public.set_feedback(uuid, text, text),
                       public.touch_last_seen(), public.is_admin(), public.is_enrolled(text) to authenticated;

do $$
declare t text;
begin
  -- прибираємо старі політики, щоб повторний запуск не падав
  for t in select format('drop policy if exists %I on public.%I', policyname, tablename)
             from pg_policies where schemaname = 'public' and policyname like 'le_%' loop
    execute t;
  end loop;
end $$;

create policy le_profiles_read   on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy le_profiles_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy le_codes_admin on public.access_codes for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy le_enroll_read  on public.enrollments for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy le_enroll_admin on public.enrollments for all    to authenticated using (public.is_admin()) with check (public.is_admin());

create policy le_progress_read   on public.progress for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy le_progress_insert on public.progress for insert to authenticated with check (user_id = auth.uid() and public.is_enrolled(course_id));
create policy le_progress_admin  on public.progress for delete to authenticated using (public.is_admin());

create policy le_hw_read   on public.homework for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy le_hw_insert on public.homework for insert to authenticated with check (user_id = auth.uid() and public.is_enrolled(course_id));
create policy le_hw_update on public.homework for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy le_quiz_read   on public.quiz_results for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy le_quiz_insert on public.quiz_results for insert to authenticated with check (user_id = auth.uid() and public.is_enrolled(course_id));
create policy le_quiz_update on public.quiz_results for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy le_cert_read   on public.certificates for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy le_cert_insert on public.certificates for insert to authenticated with check (user_id = auth.uid() and public.is_enrolled(course_id));

create policy le_video_read  on public.lesson_videos for select to authenticated using (public.is_admin() or public.is_enrolled(course_id));
create policy le_video_admin on public.lesson_videos for all    to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- Початковий код доступу START-2027 (Старт, обидві частини) ----------
insert into public.access_codes (code_hash, code_hint, courses, note)
values ('ec2a399a71eda92ad8ca1b61e53a63b2fcdef4c9217c1d6c16c435a0831d132f', 'START-…', array['start','start-pro'], 'Старт, потік 2027')
on conflict (code_hash) do nothing;

-- ---------- ЗРОБИТИ СЕБЕ АДМІНОМ ----------
-- Спершу зареєструйтеся на сторінці learn/ своїм email, потім виконайте
-- (замінивши адресу на свою):
--   update public.profiles set is_admin = true where email = 'ваша@пошта';
