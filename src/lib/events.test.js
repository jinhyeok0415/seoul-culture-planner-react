import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_FILTERS, PAGE_SIZE, applyEventFilters, filtersToParams, parseFilters, sanitizeSearch } from './events'

// Supabase 쿼리 빌더를 흉내 내는 체이닝 목(mock): 호출 기록만 남긴다.
function fakeQuery() {
  const q = {}
  for (const m of ['or', 'eq', 'gte', 'lte', 'gt', 'lt', 'order', 'range']) q[m] = vi.fn(() => q)
  return q
}
const TODAY = '2026-12-20'

describe('sanitizeSearch', () => {
  it('PostgREST 문법을 깨는 문자를 제거하고 공백을 정리한다', () => {
    expect(sanitizeSearch('  서울,  (전시)%_ ')).toBe('서울 전시')
    expect(sanitizeSearch('a*b\\c')).toBe('a b c')
  })
  it('빈 값은 빈 문자열', () => {
    expect(sanitizeSearch()).toBe('')
  })
})

describe('parseFilters', () => {
  it('파라미터가 없으면 기본값을 돌려준다', () => {
    expect(parseFilters(new URLSearchParams(''))).toEqual(DEFAULT_FILTERS)
  })
  it('한글 검색어와 값을 읽는다', () => {
    const f = parseFilters(new URLSearchParams('q=전시&category=전시/미술&district=종로구&free=1&period=ended&sort=title_asc&page=3'))
    expect(f).toEqual({ q: '전시', category: '전시/미술', district: '종로구', free: true, period: 'ended', sort: 'title_asc', page: 3 })
  })
  it('허용되지 않은 period/sort 와 잘못된 page 는 기본값으로 되돌린다', () => {
    const f = parseFilters(new URLSearchParams('period=hack&sort=drop%20table&page=-5'))
    expect(f.period).toBe('current')
    expect(f.sort).toBe('end_asc')
    expect(f.page).toBe(1)
    expect(parseFilters(new URLSearchParams('page=abc')).page).toBe(1)
  })
})

describe('filtersToParams', () => {
  it('기본값은 URL 에 넣지 않는다', () => {
    expect(filtersToParams(DEFAULT_FILTERS).toString()).toBe('')
  })
  it('parseFilters 와 왕복해도 같은 값이 나온다', () => {
    const f = { ...DEFAULT_FILTERS, q: '한글 검색', free: true, sort: 'start_desc', page: 2 }
    expect(parseFilters(filtersToParams(f))).toEqual(f)
  })
})

describe('applyEventFilters', () => {
  it('기본 조건: 종료되지 않은 행사, 종료 임박순, 1페이지', () => {
    const q = fakeQuery()
    applyEventFilters(q, DEFAULT_FILTERS, TODAY)
    expect(q.gte).toHaveBeenCalledWith('end_date', TODAY)
    expect(q.order).toHaveBeenNthCalledWith(1, 'end_date', { ascending: true })
    expect(q.range).toHaveBeenCalledWith(0, PAGE_SIZE - 1)
    expect(q.or).not.toHaveBeenCalled()
  })
  it('검색어는 제목·장소 ilike 조건으로 만든다', () => {
    const q = fakeQuery()
    applyEventFilters(q, { ...DEFAULT_FILTERS, q: '서울 전시' }, TODAY)
    expect(q.or).toHaveBeenCalledWith('title.ilike.%서울 전시%,place.ilike.%서울 전시%')
  })
  it('특수문자만 있는 검색어는 조건을 만들지 않는다', () => {
    const q = fakeQuery()
    applyEventFilters(q, { ...DEFAULT_FILTERS, q: '%,()' }, TODAY)
    expect(q.or).not.toHaveBeenCalled()
  })
  it('분류·자치구·무료 조건을 적용한다', () => {
    const q = fakeQuery()
    applyEventFilters(q, { ...DEFAULT_FILTERS, category: '클래식', district: '용산구', free: true }, TODAY)
    expect(q.eq).toHaveBeenCalledWith('category', '클래식')
    expect(q.eq).toHaveBeenCalledWith('district', '용산구')
    expect(q.eq).toHaveBeenCalledWith('is_free', true)
  })
  it.each([
    ['ongoing', 'lte', ['start_date', TODAY]],
    ['upcoming', 'gt', ['start_date', TODAY]],
    ['ended', 'lt', ['end_date', TODAY]],
  ])('기간 %s 조건', (period, method, args) => {
    const q = fakeQuery()
    applyEventFilters(q, { ...DEFAULT_FILTERS, period }, TODAY)
    expect(q[method]).toHaveBeenCalledWith(...args)
  })
  it('기간 all 은 날짜 조건을 걸지 않는다', () => {
    const q = fakeQuery()
    applyEventFilters(q, { ...DEFAULT_FILTERS, period: 'all' }, TODAY)
    expect(q.gte).not.toHaveBeenCalled()
    expect(q.lt).not.toHaveBeenCalled()
  })
  it('정렬과 페이지 범위를 계산한다', () => {
    const q = fakeQuery()
    applyEventFilters(q, { ...DEFAULT_FILTERS, sort: 'start_desc', page: 3 }, TODAY)
    expect(q.order).toHaveBeenNthCalledWith(1, 'start_date', { ascending: false })
    expect(q.order).toHaveBeenNthCalledWith(2, 'id') // 페이지 경계에서 순서가 흔들리지 않게 보조 정렬
    expect(q.range).toHaveBeenCalledWith(PAGE_SIZE * 2, PAGE_SIZE * 3 - 1)
  })
})
