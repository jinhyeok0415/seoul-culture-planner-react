import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDebounce } from './useDebounce'

describe('useDebounce (커스텀 훅)', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('처음에는 초기값을 그대로 돌려준다', () => {
    const { result } = renderHook(() => useDebounce('서울', 400))
    expect(result.current).toBe('서울')
  })

  it('값이 바뀌어도 delay 가 지나기 전에는 이전 값을 유지한다', () => {
    const { result, rerender } = renderHook(({ v }) => useDebounce(v, 400), { initialProps: { v: 'a' } })
    rerender({ v: 'ab' })
    act(() => vi.advanceTimersByTime(399))
    expect(result.current).toBe('a')
    act(() => vi.advanceTimersByTime(1))
    expect(result.current).toBe('ab')
  })

  it('연속 입력 중에는 타이머가 다시 시작되어 마지막 값만 반영된다', () => {
    const { result, rerender } = renderHook(({ v }) => useDebounce(v, 400), { initialProps: { v: '' } })
    for (const v of ['전', '전시', '전시회']) {
      rerender({ v })
      act(() => vi.advanceTimersByTime(300))
    }
    expect(result.current).toBe('') // 아직 한 번도 400ms 를 채우지 못했다
    act(() => vi.advanceTimersByTime(400))
    expect(result.current).toBe('전시회')
  })
})
