// 행사 목록 조회: 필터 정의, URL 파라미터 파싱, Supabase 쿼리 조립 (순수 함수 → 테스트하기 쉽다)

export const PAGE_SIZE = 12

export const PERIODS = [
  { value: 'current', label: '진행중 · 예정' },
  { value: 'ongoing', label: '진행중' },
  { value: 'upcoming', label: '예정' },
  { value: 'ended', label: '종료' },
  { value: 'all', label: '전체' },
]

export const SORTS = [
  { value: 'end_asc', label: '종료 임박순', column: 'end_date', ascending: true },
  { value: 'start_asc', label: '시작일 빠른순', column: 'start_date', ascending: true },
  { value: 'start_desc', label: '시작일 늦은순', column: 'start_date', ascending: false },
  { value: 'title_asc', label: '제목순 (가나다)', column: 'title', ascending: true },
]

export const DEFAULT_FILTERS = {
  q: '',
  category: '',
  district: '',
  free: false,
  period: 'current',
  sort: 'end_asc',
  page: 1,
}

// PostgREST or() 문법을 깨뜨릴 수 있는 문자를 공백으로 바꾼다.
export function sanitizeSearch(q = '') {
  return q.replace(/[%_,()\\*]/g, ' ').replace(/\s+/g, ' ').trim()
}

export function parseFilters(params) {
  const get = (k) => params.get(k) ?? ''
  const period = get('period')
  const sort = get('sort')
  const page = Number.parseInt(get('page'), 10)
  return {
    q: get('q'),
    category: get('category'),
    district: get('district'),
    free: get('free') === '1',
    period: PERIODS.some((p) => p.value === period) ? period : DEFAULT_FILTERS.period,
    sort: SORTS.some((s) => s.value === sort) ? sort : DEFAULT_FILTERS.sort,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  }
}

// 기본값과 같은 항목은 URL에서 뺀다.
export function filtersToParams(filters) {
  const params = new URLSearchParams()
  if (filters.q) params.set('q', filters.q)
  if (filters.category) params.set('category', filters.category)
  if (filters.district) params.set('district', filters.district)
  if (filters.free) params.set('free', '1')
  if (filters.period !== DEFAULT_FILTERS.period) params.set('period', filters.period)
  if (filters.sort !== DEFAULT_FILTERS.sort) params.set('sort', filters.sort)
  if (filters.page > 1) params.set('page', String(filters.page))
  return params
}

export function applyEventFilters(query, f, today) {
  let q = query
  const term = sanitizeSearch(f.q)
  if (term) q = q.or(`title.ilike.%${term}%,place.ilike.%${term}%`)
  if (f.category) q = q.eq('category', f.category)
  if (f.district) q = q.eq('district', f.district)
  if (f.free) q = q.eq('is_free', true)

  switch (f.period) {
    case 'current':
      q = q.gte('end_date', today)
      break
    case 'ongoing':
      q = q.lte('start_date', today).gte('end_date', today)
      break
    case 'upcoming':
      q = q.gt('start_date', today)
      break
    case 'ended':
      q = q.lt('end_date', today)
      break
    default:
      break
  }

  const sort = SORTS.find((s) => s.value === f.sort) ?? SORTS[0]
  q = q.order(sort.column, { ascending: sort.ascending }).order('id')

  const from = (f.page - 1) * PAGE_SIZE
  return q.range(from, from + PAGE_SIZE - 1)
}
