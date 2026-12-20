# 서울결 (Seoul Culture Planner) — React 버전

서울시 문화행사를 검색하고, 가고 싶은 행사를 **내 일정**에 담아 관리하는 웹 서비스입니다.
서울 열린데이터광장 `culturalEventInfo` Open API 데이터를 **Supabase Edge Function** 으로 수집해 Supabase(PostgreSQL)에 저장하고,
React 화면은 저장된 데이터를 검색·정렬·필터링해서 보여 줍니다.

> 같은 주제의 JSP(Tomcat + MySQL) 버전: `seoul-culture-planner-jsp`

- 배포 주소: https://jinhyeok0415.github.io/seoul-culture-planner-react/

## 주요 기능

| 기능 | 설명 |
| --- | --- |
| 회원가입 / 로그인 / 로그아웃 | Supabase Auth(이메일·비밀번호). 비로그인으로 전용 페이지에 들어오면 로그인 화면으로 이동 |
| 행사 검색·필터·정렬 | 제목·장소 키워드(디바운스), 분류, 자치구, 무료 여부, 기간, 정렬, 페이지네이션. 상태는 URL 쿼리로 유지 |
| 내 일정 CRUD | 행사를 일정에 담기(방문일·메모) / 수정 / 다녀옴 표시 / 삭제 |
| 찜 | 행사 상세에서 ♡ 찜하기 / 해제, `내 찜` 목록 |
| 후기 | 별점(1~5) + 한줄평(300자) 작성·수정·삭제, `내 후기` 목록 |
| 데이터 수집 | 홈/목록의 "최신 행사 데이터 가져오기" → Edge Function 이 서울 API 를 호출해 `events` 에 upsert (6시간 제한) |

모든 데이터 요청에 **로딩·에러·빈 결과 상태**를 화면에 표시하고, 입력값(이메일 형식, 비밀번호 규칙, 날짜 범위, 글자 수)을 검증합니다.

## 기술 스택

React 19 + Vite · react-router-dom 7 · Supabase (Auth, PostgreSQL + RLS, Edge Functions) · Vitest + React Testing Library · Playwright(화면 점검) · 반응형 CSS(모바일·태블릿·데스크톱)

## 폴더 구조

```
React_Project
├─ src
│   ├─ components\   공용 컴포넌트 (EventCard, PlanForm, ReviewForm, StarRating ...)
│   ├─ pages\        화면 (Home, Events, EventDetail, Login, Signup, MyPlans, MyFavorites, MyReviews)
│   ├─ hooks\        커스텀 훅 (useDebounce, useEvents, usePlans, useFavorites, useReviews ...)
│   ├─ context\      AuthContext (로그인 상태)
│   └─ lib\          supabase 클라이언트, 검증·포맷·필터 유틸
├─ supabase
│   ├─ migrations\   테이블 생성 / RLS 정책 / 권한(GRANT) SQL
│   └─ functions\sync-events\   서울 API 수집 Edge Function
└─ e2e\              Playwright 화면 점검 스크립트
```

## 실행 방법

### 1. 환경 변수

`.env.example` 을 `.env` 로 복사하고 Supabase 프로젝트의 값을 입력합니다. (`.env` 는 Git 에 올라가지 않습니다.)

```
VITE_SUPABASE_URL=https://<프로젝트 ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon 또는 publishable key>
```

### 2. 실행

```
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest 단위·컴포넌트 테스트 (86개)
npm run build      # 배포용 빌드 → dist
```

### 3. Supabase 준비 (새 프로젝트를 쓰는 경우)

1. Supabase 에서 프로젝트를 만들고 Auth > Providers > Email 에서 **Confirm email 을 끕니다**(개발·시연 편의).
2. `supabase\migrations\` 의 SQL 3개를 순서대로 실행합니다 (CLI: `supabase db push`).
   - 테이블 생성 → **RLS 켜기 + 본인 데이터만 접근 정책** → 최소 권한 GRANT
3. 서울 열린데이터광장 인증키를 Edge Function secret 으로 등록하고 함수를 배포합니다. (키는 브라우저에 노출되지 않습니다.)
   ```
   supabase secrets set SEOUL_API_KEY=<인증키>
   supabase functions deploy sync-events
   ```
4. 앱에서 "최신 행사 데이터 가져오기"를 눌러 `events` 를 채웁니다.

## 보안

- 모든 테이블에 **RLS** 를 켜고 `auth.uid() = user_id` 일 때만 읽기·쓰기 허용 (`events` 는 공개 읽기, 쓰기는 Edge Function 만)
- 외부 API 키는 Edge Function secret 으로만 보관 — 브라우저 코드·저장소에 없음
- `.env` 는 gitignore, 저장소에는 `.env.example` 만 포함

## 배포 (GitHub Pages + Supabase)

- 화면(정적 파일)은 **GitHub Pages** 에, DB·로그인·Edge Function 은 **Supabase** 에 배포되어 있습니다.
- `main` 에 푸시하면 `.github/workflows/deploy.yml` 이 테스트(`npm test`) → 빌드(`npm run build`) → 배포를 자동으로 실행합니다.
- 빌드 환경변수는 저장소 Settings > Secrets and variables > Actions > **Variables** 의 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (anon 키는 브라우저에 공개되는 키이며, 데이터 보호는 RLS 가 담당).
- **서울 API 키는 브라우저·저장소 어디에도 없습니다.** Supabase Edge Function `sync-events` 의 secret(`SEOUL_API_KEY`)에만 있고, 화면은 Edge Function 이 DB 에 저장한 결과만 읽습니다.
- 하위 경로(`/seoul-culture-planner-react/`) 배포를 위해 `VITE_BASE` 와 라우터 `basename` 을 사용하고, 새로고침 시 화면이 깨지지 않도록 빌드 후 `index.html` 을 `404.html` 로 복사합니다.
- Edge Function 배포: `npx supabase functions deploy sync-events`, secret: `npx supabase secrets set SEOUL_API_KEY=...`
- Supabase > Auth > URL Configuration 의 **Site URL / Redirect URLs** 에 위 배포 주소를 추가합니다.

## 스크린샷

모든 화면은 실제 Supabase 데이터로 Playwright 가 촬영한 것입니다(`screenshots/ui`, 코드·다이어그램·테스트 결과는 `screenshots/code|diagrams|tests`).

| 홈 | 행사 검색(한글) | 내 일정 |
| --- | --- | --- |
| ![홈](screenshots/ui/F0_01_home.png) | ![검색](screenshots/ui/F2_08_events_search.png) | ![내 일정](screenshots/ui/F3_14_my_plans.png) |

| 로그인 실패 | 비로그인 접근 차단 | 모바일 390px |
| --- | --- | --- |
| ![로그인 실패](screenshots/ui/F1_04_login_fail.png) | ![차단](screenshots/ui/F1_02_protected_redirect.png) | ![모바일](screenshots/ui/R_18_mobile_events.png) |

테스트 결과: Vitest 86개 통과 → ![Vitest](screenshots/tests/vitest_run.png)
