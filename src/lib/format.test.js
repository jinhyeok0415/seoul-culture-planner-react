import { describe, expect, it } from 'vitest'
import { daysUntil, formatPeriod, getEventStatus, kstToday } from './format'

describe('kstToday', () => {
  it('UTC 15시 이후는 한국 시간으로 다음 날이 된다', () => {
    expect(kstToday(new Date('2026-12-19T15:30:00Z'))).toBe('2026-12-20')
    expect(kstToday(new Date('2026-12-19T14:59:00Z'))).toBe('2026-12-19')
  })
})

describe('formatPeriod', () => {
  it('기간과 하루짜리 행사를 구분해 표시한다', () => {
    expect(formatPeriod('2026-12-18', '2027-04-04')).toBe('2026.12.18 ~ 2027.04.04')
    expect(formatPeriod('2026-12-20', '2026-12-20')).toBe('2026.12.20')
    expect(formatPeriod('', '')).toBe('')
  })
})

describe('getEventStatus', () => {
  const today = '2026-12-20'
  it('종료 / 예정 / 진행중을 판정한다 (경계 포함)', () => {
    expect(getEventStatus('2026-12-01', '2026-12-19', today).key).toBe('ended')
    expect(getEventStatus('2026-12-21', '2026-12-30', today).key).toBe('upcoming')
    expect(getEventStatus('2026-12-20', '2026-12-20', today).key).toBe('ongoing')
    expect(getEventStatus('2026-12-01', '2026-12-20', today).label).toBe('진행중')
  })
})

describe('daysUntil', () => {
  it('남은 일수를 계산한다', () => {
    expect(daysUntil('2026-12-25', '2026-12-20')).toBe(5)
    expect(daysUntil('2026-12-20', '2026-12-20')).toBe(0)
    expect(daysUntil('2026-12-19', '2026-12-20')).toBe(-1)
  })
})
