// 실제 브라우저(Chromium)로 핵심 흐름을 한 번 훑는 스모크 테스트. 사용: node e2e/smoke.mjs [스크린샷 폴더]
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.BASE_URL ?? 'http://localhost:5173'
const OUT = process.argv[2] ?? path.resolve('e2e/out')
fs.mkdirSync(OUT, { recursive: true })

const results = []
const consoleErrors = []
const check = (name, ok, detail = '') => {
  results.push({ name, ok })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  → ' + detail : ''}`)
}

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'ko-KR' })
const page = await ctx.newPage()
page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()))
page.on('pageerror', (e) => consoleErrors.push(String(e)))
const shot = (name) => page.screenshot({ path: path.join(OUT, `${name}.png`) })

// 1. 홈
await page.goto(BASE)
await page.waitForSelector('.stack-card', { timeout: 15000 })
check('홈: 실데이터 추천 카드 표시', (await page.locator('.stack-card').count()) > 0)
check('홈: 통계 3개 표시', (await page.locator('.stats dd').count()) === 3)
await shot('01_home')

// 2. 비로그인 접근 차단
await page.goto(`${BASE}/my/plans`)
await page.waitForURL('**/login')
check('비로그인 /my/plans → 로그인 화면 이동', page.url().endsWith('/login'))
check('비로그인 차단 안내 문구', await page.getByText('로그인이 필요한 페이지입니다').isVisible())
await shot('02_protected_redirect')

// 3. 로그인 검증 / 실패
await page.getByRole('button', { name: '로그인', exact: true }).click()
check('로그인: 빈 입력 오류 표시', (await page.locator('.field-error').count()) === 2)
await shot('03_login_empty')
await page.getByLabel('이메일').fill('tester1@seoulgyeol.test')
await page.getByLabel('비밀번호').fill('wrongpass123')
await page.getByRole('button', { name: '로그인', exact: true }).click()
await page.waitForSelector('.form-error')
check('로그인: 잘못된 비밀번호 안내', (await page.locator('.form-error').innerText()).includes('올바르지 않습니다'))
await shot('04_login_fail')

// 4. 회원가입 검증 / 중복 / 성공
await page.goto(`${BASE}/signup`)
await page.getByLabel('이메일').fill('not-an-email')
await page.getByLabel('닉네임').fill('')
await page.locator('input[autocomplete="new-password"]').first().fill('abc')
await page.locator('input[autocomplete="new-password"]').nth(1).fill('abd')
await page.getByRole('button', { name: '가입하기' }).click()
check('가입: 형식·규칙 오류 4개 표시', (await page.locator('.field-error').count()) === 4)
await shot('05_signup_invalid')

await page.getByLabel('이메일').fill('tester1@seoulgyeol.test')
await page.getByLabel('닉네임').fill('중복테스트')
await page.locator('input[autocomplete="new-password"]').first().fill('Test1234!')
await page.locator('input[autocomplete="new-password"]').nth(1).fill('Test1234!')
await page.getByRole('button', { name: '가입하기' }).click()
await page.waitForSelector('.form-error')
check('가입: 중복 이메일 안내', (await page.locator('.form-error').innerText()).includes('이미 가입'))
await shot('06_signup_duplicate')

const email = `e2e${Date.now()}@seoulgyeol.test`
await page.getByLabel('이메일').fill(email)
await page.getByLabel('닉네임').fill('이투이 사용자')
await page.getByRole('button', { name: '가입하기' }).click()
await page.waitForURL('**/events', { timeout: 20000 })
check('가입 성공 → 자동 로그인 후 행사 목록 이동', page.url().includes('/events'))
check('내비게이션에 닉네임 표시', await page.getByText('이투이 사용자님').isVisible())

// 5. 행사 검색·필터·정렬·페이지네이션
await page.waitForSelector('.event-card', { timeout: 15000 })
const totalText = await page.locator('.result-bar').innerText()
check('목록: 총 건수와 카드 표시', /총\s*[\d,]+건/.test(totalText) && (await page.locator('.event-card').count()) > 0, totalText.replace(/\s+/g, ' '))
await shot('07_events_default')

await page.getByLabel('행사명 또는 장소 검색').fill('전시')
await page.waitForFunction(() => location.search.includes('q='), null, { timeout: 5000 })
await page.waitForSelector('.event-card')
const afterSearch = await page.locator('.result-bar').innerText()
check('검색: 한글 검색어가 URL·결과에 반영', afterSearch !== totalText, afterSearch.replace(/\s+/g, ' '))
await shot('08_events_search')

await page.getByLabel('분류').selectOption({ index: 1 })
await page.waitForFunction(() => location.search.includes('category='))
await page.getByLabel('무료만 보기').click()
await page.waitForFunction(() => location.search.includes('free=1'))
await page.waitForTimeout(500)
check('필터: 분류+무료 조합이 URL에 반영', page.url().includes('category=') && page.url().includes('free=1'), page.url())
await page.getByLabel('정렬').selectOption('title_asc')
await page.waitForTimeout(800)
await shot('09_events_filtered')
await page.getByRole('button', { name: '조건 초기화' }).click()
await page.waitForFunction(() => location.search === '')
await page.waitForSelector('.pagination', { timeout: 10000 })
await page.getByRole('button', { name: '다음' }).click()
await page.waitForFunction(() => location.search.includes('page=2'))
await page.waitForFunction(() => /2\s*\/\s*\d+\s*페이지/.test(document.querySelector('.result-bar')?.innerText ?? ''), null, { timeout: 10000 })
check('페이지네이션: 2페이지 이동', page.url().includes('page=2'), (await page.locator('.result-bar').innerText()).replace(/\s+/g, ' '))

await page.goto(`${BASE}/events?q=zzzqqq존재하지않는행사`)
await page.waitForSelector('.state-empty')
check('빈 결과: 안내 메시지 표시', await page.getByText('조건에 맞는 행사가 없습니다').isVisible())
await shot('10_events_empty')

// 6. 상세 → 일정 담기 (기간 검증 포함)
await page.goto(`${BASE}/events`)
await page.waitForSelector('.event-card')
await page.locator('.event-card').first().click()
await page.waitForSelector('.detail-main')
await shot('11_event_detail')
await page.getByRole('button', { name: '내 일정에 담기' }).click()
await page.getByLabel('방문 예정일 (선택)').fill('2000-01-01')
await page.getByRole('button', { name: '일정에 담기' }).click()
check('일정: 행사 기간 밖 날짜 거부', await page.getByText('행사 기간').first().isVisible())
await shot('12_plan_invalid_date')

const range = await page.getByLabel('방문 예정일 (선택)').evaluate((el) => ({ min: el.min, max: el.max }))
const today = new Date().toISOString().slice(0, 10)
const visit = today < range.min ? range.min : today > range.max ? range.max : today
await page.getByLabel('방문 예정일 (선택)').fill(visit)
await page.getByLabel('메모 (선택)').fill('친구와 함께 관람 예정 🎨 한글 메모')
await page.getByRole('button', { name: '일정에 담기' }).click()
await page.getByText('이미 내 일정에 담긴 행사입니다').waitFor({ timeout: 10000 })
check('일정: 담기 성공', true)
await shot('13_plan_added')

// 7. 내 일정 CRUD
await page.getByRole('link', { name: '내 일정에서 수정하기' }).click()
await page.waitForSelector('.plan-item')
check('내 일정: 담은 행사 표시', (await page.locator('.plan-item').count()) === 1)
check('내 일정: 한글·이모지 메모 보존', await page.getByText('친구와 함께 관람 예정 🎨 한글 메모').isVisible())
await shot('14_my_plans')

await page.getByRole('button', { name: '수정', exact: true }).click()
await page.getByLabel('메모 (선택)').fill('수정된 메모입니다')
await page.getByRole('button', { name: '수정 저장' }).click()
await page.getByText('수정된 메모입니다').waitFor()
check('내 일정: 메모 수정', true)

await page.getByRole('button', { name: '다녀옴으로 표시' }).click()
await page.locator('.chip-plan-done').waitFor()
check('내 일정: 상태 다녀옴 변경', true)
await page.getByRole('tab', { name: /다녀옴/ }).click()
check('내 일정: 탭 필터', (await page.locator('.plan-item').count()) === 1)
await shot('15_my_plans_done')

await page.getByRole('button', { name: '삭제', exact: true }).click()
await shot('16_delete_confirm')
await page.getByRole('button', { name: '삭제', exact: true }).click()
await page.getByText('아직 담아 둔 일정이 없어요').waitFor()
check('내 일정: 삭제 후 빈 상태', true)
await shot('17_my_plans_empty')

// 8. 로그아웃 → 다시 차단
await page.getByRole('button', { name: '로그아웃' }).click()
await page.getByRole('navigation', { name: '주 메뉴' }).getByRole('link', { name: '회원가입' }).waitFor()
check('로그아웃: 내비게이션이 비로그인 상태로 전환', true)
await page.goto(`${BASE}/my/plans`)
await page.waitForURL('**/login')
check('로그아웃 후 /my/plans 차단', true)

// 9. 모바일 / 태블릿
for (const [name, w, h] of [['mobile', 390, 844], ['tablet', 768, 1024]]) {
  const p = await (await browser.newContext({ viewport: { width: w, height: h }, locale: 'ko-KR' })).newPage()
  await p.goto(`${BASE}/events`)
  await p.waitForSelector('.event-card')
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
  check(`${name}(${w}px): 가로 스크롤 없음`, !overflow)
  await p.screenshot({ path: path.join(OUT, `18_${name}_events.png`) })
  await p.goto(BASE)
  await p.waitForSelector('.stack-card')
  await p.screenshot({ path: path.join(OUT, `19_${name}_home.png`) })
}

// 로그인 실패(400)·중복 가입(422)은 위에서 일부러 일으킨 정상적인 오류 응답이다.
const unexpected = consoleErrors.filter((e) => !/status of (400|422)/.test(e))
check('예상 밖 콘솔 오류 없음 (의도한 400/422 제외)', unexpected.length === 0, unexpected.slice(0, 3).join(' | '))
await browser.close()

const failed = results.filter((r) => !r.ok)
console.log(`\n${results.length - failed.length}/${results.length} 통과`)
process.exit(failed.length ? 1 : 0)
