-- 서울결 (Seoul Culture Planner) - 초기 스키마 + RLS
-- 공통 데이터 모델: profiles / events / plans / favorites / reviews

-- ───────────────────────── 공통 함수 ─────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ───────────────────────── profiles ─────────────────────────
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  nickname    text not null check (char_length(nickname) between 1 and 20),
  created_at  timestamptz not null default now()
);

-- 가입 시 profiles 행을 자동 생성 (nickname은 signUp metadata에서 가져옴)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, nickname)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'nickname'), ''), split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────────────────── events (외부 API 수집 데이터) ─────────────────────────
create table public.events (
  id           bigint generated always as identity primary key,
  external_id  text not null unique,          -- 서울 API HMPG_ADDR 의 cultcode
  category     text not null default '',      -- CODENAME
  district     text not null default '',      -- GUNAME
  title        text not null,
  start_date   date not null,
  end_date     date not null,
  place        text not null default '',
  org_name     text not null default '',
  target       text not null default '',      -- USE_TRGT
  fee_text     text not null default '',      -- USE_FEE
  is_free      boolean not null default false,
  image_url    text,
  link_url     text,
  lat          double precision,
  lng          double precision,
  run_time     text not null default '',      -- PRO_TIME
  performer    text not null default '',      -- PLAYER
  program      text not null default '',
  description  text not null default '',      -- ETC_DESC
  synced_at    timestamptz not null default now()
);

create index events_category_idx   on public.events (category);
create index events_district_idx   on public.events (district);
create index events_start_date_idx on public.events (start_date);
create index events_end_date_idx   on public.events (end_date);
create index events_title_idx      on public.events (title);

-- ───────────────────────── plans (내 일정) ─────────────────────────
create table public.plans (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  event_id    bigint not null references public.events (id) on delete cascade,
  visit_date  date,
  memo        text not null default '' check (char_length(memo) <= 500),
  status      text not null default 'PLANNED' check (status in ('PLANNED', 'DONE')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, event_id)
);
create index plans_user_idx on public.plans (user_id);
create trigger plans_set_updated_at before update on public.plans
  for each row execute function public.set_updated_at();

-- ───────────────────────── favorites (찜) ─────────────────────────
create table public.favorites (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  event_id    bigint not null references public.events (id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (user_id, event_id)
);
create index favorites_user_idx on public.favorites (user_id);

-- ───────────────────────── reviews (후기) ─────────────────────────
create table public.reviews (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  event_id    bigint not null references public.events (id) on delete cascade,
  rating      smallint not null check (rating between 1 and 5),
  comment     text not null default '' check (char_length(comment) <= 300),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, event_id)
);
create index reviews_user_idx on public.reviews (user_id);
create trigger reviews_set_updated_at before update on public.reviews
  for each row execute function public.set_updated_at();
