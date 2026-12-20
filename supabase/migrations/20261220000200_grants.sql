-- 테이블 권한(GRANT). RLS 정책과 별개로, 역할에 테이블 접근 권한이 있어야 한다.
-- 최소 권한 원칙: 필요한 역할에 필요한 동작만 부여한다.

-- events: 누구나 읽기, 쓰기는 service role(Edge Function)만
grant select on public.events to anon, authenticated;
grant all on public.events to service_role;

-- profiles: 본인 조회/수정 (생성은 트리거)
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;

-- 사용자 데이터: 로그인 사용자만 (행 단위 제한은 RLS 정책이 담당)
grant select, insert, update, delete on public.plans     to authenticated;
grant select, insert,         delete on public.favorites to authenticated;
grant select, insert, update, delete on public.reviews   to authenticated;
grant all on public.plans, public.favorites, public.reviews to service_role;

-- identity 시퀀스
grant usage, select on all sequences in schema public to authenticated, service_role;
