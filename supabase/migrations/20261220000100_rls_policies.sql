-- RLS (행 수준 보안) - 모든 테이블에서 켠다.
-- events : 누구나 읽기, 쓰기는 정책 없음 (Edge Function이 service role로만 upsert)
-- 그 외  : 본인(auth.uid()) 행만 select / insert / update / delete

alter table public.events    enable row level security;
alter table public.profiles  enable row level security;
alter table public.plans     enable row level security;
alter table public.favorites enable row level security;
alter table public.reviews   enable row level security;

-- events: 읽기 전용 공개
create policy "events_select_all" on public.events
  for select to anon, authenticated using (true);

-- profiles: 본인만 (insert는 트리거가 처리하므로 정책 없음)
create policy "profiles_select_own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- plans
create policy "plans_select_own" on public.plans
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "plans_insert_own" on public.plans
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "plans_update_own" on public.plans
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "plans_delete_own" on public.plans
  for delete to authenticated using ((select auth.uid()) = user_id);

-- favorites
create policy "favorites_select_own" on public.favorites
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "favorites_insert_own" on public.favorites
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "favorites_delete_own" on public.favorites
  for delete to authenticated using ((select auth.uid()) = user_id);

-- reviews
create policy "reviews_select_own" on public.reviews
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "reviews_insert_own" on public.reviews
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "reviews_update_own" on public.reviews
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "reviews_delete_own" on public.reviews
  for delete to authenticated using ((select auth.uid()) = user_id);
