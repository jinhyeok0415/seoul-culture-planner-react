import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_FILTERS } from '../lib/events'

const h = vi.hoisted(() => ({ result: null, query: null }))

vi.mock('../lib/supabase', () => {
  const makeQuery = () => {
    const q = {}
    for (const m of ['or', 'eq', 'gte', 'lte', 'gt', 'lt', 'order', 'range']) q[m] = vi.fn(() => q)
    q.then = (res, rej) => Promise.resolve(h.result).then(res, rej)
    return q
  }
  return {
    supabase: {
      from: vi.fn(() => ({
        select: vi.fn(() => {
          h.query = makeQuery()
          return h.query
        }),
      })),
    },
  }
})

const { useEvents } = await import('./useEvents')

describe('useEvents (DB 조회 훅)', () => {
  beforeEach(() => {
    h.result = null
  })

  it('처음에는 loading 상태이고, 성공하면 행사와 전체 건수를 돌려준다', async () => {
    h.result = { data: [{ id: 1, title: '전시A' }, { id: 2, title: '전시B' }], count: 40, error: null }
    const { result } = renderHook(() => useEvents(DEFAULT_FILTERS))
    expect(result.current.loading).toBe(true)
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.events).toHaveLength(2)
    expect(result.current.count).toBe(40)
    expect(result.current.error).toBe('')
  })

  it('DB 오류가 나면 사용자용 오류 메시지를 돌려주고 내부 오류는 노출하지 않는다', async () => {
    h.result = { data: null, count: null, error: { message: 'relation "x" does not exist' } }
    const { result } = renderHook(() => useEvents(DEFAULT_FILTERS))
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.error).toContain('불러오지 못했습니다')
    expect(result.current.error).not.toContain('relation')
    expect(result.current.events).toEqual([])
  })

  it('결과가 없으면 빈 배열과 count 0 을 돌려준다 (빈 결과 상태)', async () => {
    h.result = { data: [], count: 0, error: null }
    const { result } = renderHook(() => useEvents({ ...DEFAULT_FILTERS, q: '없는행사' }))
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.events).toEqual([])
    expect(result.current.count).toBe(0)
    expect(h.query.or).toHaveBeenCalled()
  })

  it('필터가 바뀌면 다시 조회한다', async () => {
    h.result = { data: [], count: 0, error: null }
    const { result, rerender } = renderHook(({ f }) => useEvents(f), { initialProps: { f: DEFAULT_FILTERS } })
    await waitFor(() => expect(result.current.loading).toBe(false))
    rerender({ f: { ...DEFAULT_FILTERS, category: '클래식' } })
    await waitFor(() => expect(h.query.eq).toHaveBeenCalledWith('category', '클래식'))
  })
})
