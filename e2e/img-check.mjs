// 목록의 포스터 이미지가 실제로 로드되는지(깨진 이미지 비율) 확인한다.
import { chromium } from 'playwright'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await page.goto('http://localhost:5173/events')
await page.waitForSelector('.event-card')
await page.waitForTimeout(4000)
const info = await page.$$eval('.event-card img.poster', (imgs) =>
  imgs.map((i) => ({ ok: i.complete && i.naturalWidth > 0, w: i.naturalWidth, h: i.naturalHeight, src: i.src.slice(0, 80) })),
)
console.log(`img 태그 ${info.length}개, 로드 성공 ${info.filter((i) => i.ok).length}개, 대체 이미지 ${await page.locator('.poster-fallback').count()}개`)
info.filter((i) => !i.ok).forEach((i) => console.log('로드 안 됨:', i.src))
info.slice(0, 2).forEach((i) => console.log(i.w + 'x' + i.h))
await page.screenshot({ path: process.argv[2] })
await browser.close()
