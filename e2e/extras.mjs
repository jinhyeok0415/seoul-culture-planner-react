// 추가 기능(F4 찜, F5 후기) 검증: ① 실제 Supabase RLS 격리(두 사용자) ② 브라우저 흐름.
// 사용: node e2e/extras.mjs [스크린샷 폴더]   (dev 서버가 BASE_URL 에서 실행 중이어야 함)
import { chromium } from 'playwright'
import { createClient } from '@supabase/supabase-js'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.BASE_URL ?? 'http://localhost:5173'
const OUT = process.argv[2] ?? path.resolve('e2e/out-extras')
fs.mkdirSync(OUT, { recursive: true })

const env = Object.fromEntries(
  fs
    .readFileSync('.env', 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.includes('=') && !l.startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
)

const results = []
const check = (name, ok, detail = '') => {
  results.push({ name, ok })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  → ' + detail : ''}`)
}

const stamp = Date.now()
const PASSWORD = 'Test1234!'
const emailA = `rlsa${stamp}@seoulgyeol.test`
const emailB = `rlsb${stamp}@seoulgyeol.test`
const emailUi = `ext${stamp}@seoulgyeol.test`

// ───────────── ① RLS 격리 (API 수준) ─────────────
const newClient = () => createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false } })
const a = newClient()
const b = newClient()
for (const [c, email, nick] of [[a, emailA, '에이'], [b, emailB, '비']]) {
  const { error } = await c.auth.signUp({ email, password: PASSWORD, options: { data: { nickname: nick } } })
  if (error) throw new Error('가입 실패: ' + error.message)
}
const anon = newClient()
const { data: anyEvent } = await anon.from('events').select('id').limit(1).single()
const eventId = anyEvent.id

const favA = await a.from('favorites').insert({ event_id: eventId }).select('*').single()
check('A: 찜 추가', !favA.error && favA.data.event_id === eventId)
const dupFav = await a.from('favorites').insert({ event_id: eventId })
check('A: 같은 행사 중복 찜 거부(23505)', dupFav.error?.code === '23505')
const revA = await a.from('reviews').insert({ event_id: eventId, rating: 5, comment: 'A 의 비공개 후기' }).select('*').single()
check('A: 후기 작성', !revA.error && revA.data.rating === 5)
const badRating = await a.from('reviews').insert({ event_id: eventId + 100000, rating: 9, comment: '' })
check('A: 별점 범위 밖(9)·없는 행사 거부', Boolean(badRating.error))

const bFavs = await b.from('favorites').select('*')
const bRevs = await b.from('reviews').select('*')
check('B: A 의 찜이 보이지 않음(RLS select)', !bFavs.error && bFavs.data.length === 0)
check('B: A 의 후기가 보이지 않음(RLS select)', !bRevs.error && bRevs.data.length === 0)
const bUpd = await b.from('reviews').update({ rating: 1, comment: '탈취' }).eq('id', revA.data.id).select('*')
check('B: A 의 후기 수정 불가(0행)', !bUpd.error && bUpd.data.length === 0)
const bDelFav = await b.from('favorites').delete().eq('id', favA.data.id).select('*')
const bDelRev = await b.from('reviews').delete().eq('id', revA.data.id).select('*')
check('B: A 의 찜·후기 삭제 불가(0행)', bDelFav.data?.length === 0 && bDelRev.data?.length === 0)
const bSpoof = await b.from('reviews').insert({ event_id: eventId, rating: 3, comment: '위조', user_id: favA.data.user_id })
check('B: user_id 를 A 로 위조한 insert 거부', Boolean(bSpoof.error))
const stillA = await a.from('reviews').select('*').eq('id', revA.data.id).single()
check('A 의 후기는 그대로 유지', stillA.data?.rating === 5 && stillA.data?.comment === 'A 의 비공개 후기')
await a.from('favorites').delete().eq('id', favA.data.id)
await a.from('reviews').delete().eq('id', revA.data.id)

// ───────────── ② 브라우저 흐름 ─────────────
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'ko-KR' })
const page = await ctx.newPage()
const consoleErrors = []
page.on('console', (m) => m.type() === 'error' && !m.text().includes('Failed to load resource') && consoleErrors.push(m.text()))
page.on('pageerror', (e) => consoleErrors.push(String(e)))
const shot = (name) => page.screenshot({ path: path.join(OUT, `${name}.png`) })

await page.goto(`${BASE}/my/favorites`)
await page.waitForURL('**/login')
check('비로그인 /my/favorites → 로그인 이동', page.url().endsWith('/login'))
await page.goto(`${BASE}/my/reviews`)
await page.waitForURL('**/login')
check('비로그인 /my/reviews → 로그인 이동', page.url().endsWith('/login'))

await page.goto(`${BASE}/signup`)
await page.getByLabel('이메일').fill(emailUi)
await page.getByLabel('닉네임').fill('추가기능 사용자')
await page.locator('input[autocomplete="new-password"]').first().fill(PASSWORD)
await page.locator('input[autocomplete="new-password"]').nth(1).fill(PASSWORD)
await page.getByRole('button', { name: '가입하기' }).click()
await page.waitForURL('**/events', { timeout: 20000 })
check('내비게이션에 내 찜·내 후기 메뉴', (await page.getByRole('link', { name: '내 찜' }).isVisible()) && (await page.getByRole('link', { name: '내 후기' }).isVisible()))

// 빈 상태
await page.getByRole('link', { name: '내 찜' }).click()
await page.getByText('아직 찜한 행사가 없어요').waitFor()
check('내 찜: 빈 상태 안내', true)
await shot('F4_01_favorites_empty')
await page.getByRole('link', { name: '내 후기' }).click()
await page.getByText('아직 남긴 후기가 없어요').waitFor()
check('내 후기: 빈 상태 안내', true)
await shot('F5_01_reviews_empty')

// 상세에서 찜
await page.goto(`${BASE}/events`)
await page.waitForSelector('.event-card')
await page.locator('.event-card').first().click()
await page.waitForSelector('.detail-main')
const title = await page.locator('h1').first().innerText()
await page.getByRole('button', { name: '♡ 찜하기' }).click()
await page.getByRole('button', { name: '♥ 찜한 행사' }).waitFor()
check('찜하기 → 찜한 상태로 전환', true)
await shot('F4_02_detail_favorited')
await page.reload()
await page.getByRole('button', { name: '♥ 찜한 행사' }).waitFor()
check('새로고침 후에도 찜 상태 유지(서버 저장)', true)

await page.getByRole('link', { name: '내 찜' }).click()
await page.waitForSelector('.plan-item')
check('내 찜 목록에 행사 표시', (await page.locator('.plan-item').innerText()).includes(title))
await shot('F4_03_favorites_list')

// 후기
await page.goBack()
await page.getByRole('button', { name: '후기 남기기' }).click()
await page.getByRole('button', { name: '후기 등록' }).click()
check('후기: 별점 없이 등록 → 오류', await page.getByText('별점을 1~5점 중에서 선택해 주세요.').isVisible())
await shot('F5_02_review_invalid')
await page.getByRole('radio', { name: '4점' }).click()
await page.getByLabel(/한줄평/).fill('분위기가 좋았어요 😀 한글 후기')
await page.getByRole('button', { name: '후기 등록' }).click()
await page.getByRole('img', { name: '별점 5점 만점에 4점' }).waitFor()
check('후기 등록 → 별점·한줄평 표시', await page.getByText('분위기가 좋았어요 😀 한글 후기').isVisible())
await shot('F5_03_review_saved')

await page.getByRole('link', { name: '내 후기' }).click()
await page.waitForSelector('.plan-item')
check('내 후기 목록에 후기 표시', (await page.locator('.plan-item').innerText()).includes('분위기가 좋았어요'))
await shot('F5_04_reviews_list')
await page.getByRole('button', { name: '수정' }).click()
await page.getByRole('radio', { name: '5점' }).click()
await page.getByLabel(/한줄평/).fill('다시 가고 싶어요')
await page.getByRole('button', { name: '후기 수정' }).click()
await page.getByRole('img', { name: '별점 5점 만점에 5점' }).waitFor()
check('후기 수정 반영', await page.getByText('다시 가고 싶어요').isVisible())
await shot('F5_05_review_edited')
await page.getByRole('button', { name: '삭제' }).click()
await page.getByRole('alertdialog').waitFor()
await shot('F5_06_review_delete_confirm')
await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click()
await page.getByText('아직 남긴 후기가 없어요').waitFor()
check('후기 삭제 후 빈 상태', true)

// 찜 해제
await page.getByRole('link', { name: '내 찜' }).click()
await page.waitForSelector('.plan-item')
await page.getByRole('button', { name: '찜 해제' }).click()
await page.getByText('아직 찜한 행사가 없어요').waitFor()
check('찜 해제 후 빈 상태', true)
await shot('F4_04_favorite_removed')

// 반응형
for (const [name, w, h] of [['mobile', 390, 844], ['tablet', 768, 1024]]) {
  await page.setViewportSize({ width: w, height: h })
  await page.goto(`${BASE}/events`)
  await page.waitForSelector('.event-card')
  await page.locator('.event-card').first().click()
  await page.waitForSelector('.detail-main')
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
  check(`상세(찜·후기) ${w}px: 가로 스크롤 없음`, !overflow)
  await shot(`F45_responsive_${name}_${w}`)
}

check('콘솔 에러/페이지 에러 없음', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '))
await browser.close()

const failed = results.filter((r) => !r.ok)
console.log(`\n${results.length - failed.length}/${results.length} 통과`)
console.log('생성된 테스트 계정: ' + [emailA, emailB, emailUi].join(', '))
process.exit(failed.length ? 1 : 0)
