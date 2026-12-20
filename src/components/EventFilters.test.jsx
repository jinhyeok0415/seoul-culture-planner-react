import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_FILTERS } from '../lib/events'
import EventFilters from './EventFilters'

const facets = { categories: ['교육/체험', '클래식'], districts: ['용산구', '종로구'] }

describe('EventFilters (검색·필터·정렬)', () => {
  describe('디바운스 검색 (가짜 타이머)', () => {
    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())

    it('입력하는 동안에는 검색을 호출하지 않고, 400ms 멈추면 한 번만 호출한다', () => {
      const onChange = vi.fn()
      render(<EventFilters filters={DEFAULT_FILTERS} facets={facets} onChange={onChange} onReset={vi.fn()} />)
      const input = screen.getByLabelText('행사명 또는 장소 검색')
      fireEvent.change(input, { target: { value: '전' } })
      act(() => vi.advanceTimersByTime(200))
      fireEvent.change(input, { target: { value: '전시' } })
      act(() => vi.advanceTimersByTime(399))
      expect(onChange).not.toHaveBeenCalled()
      act(() => vi.advanceTimersByTime(1))
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledWith({ q: '전시' })
    })
  })

  it('검색 버튼(Enter)은 기다리지 않고 바로 검색한다 (앞뒤 공백 제거)', async () => {
    const onChange = vi.fn()
    render(<EventFilters filters={DEFAULT_FILTERS} facets={facets} onChange={onChange} onReset={vi.fn()} />)
    await userEvent.type(screen.getByLabelText('행사명 또는 장소 검색'), ' 클래식 {Enter}')
    expect(onChange).toHaveBeenCalledWith({ q: '클래식' })
  })

  it('분류·자치구는 DB 에서 가져온 선택지로 채워지고, 선택하면 해당 값으로 onChange 를 호출한다', async () => {
    const onChange = vi.fn()
    render(<EventFilters filters={DEFAULT_FILTERS} facets={facets} onChange={onChange} onReset={vi.fn()} />)
    expect(screen.getByRole('option', { name: '용산구' })).toBeInTheDocument()
    await userEvent.selectOptions(screen.getByLabelText('분류'), '클래식')
    expect(onChange).toHaveBeenCalledWith({ category: '클래식' })
    await userEvent.selectOptions(screen.getByLabelText('정렬'), 'title_asc')
    expect(onChange).toHaveBeenCalledWith({ sort: 'title_asc' })
  })

  it('무료만 보기와 조건 초기화가 동작한다', async () => {
    const onChange = vi.fn()
    const onReset = vi.fn()
    render(<EventFilters filters={DEFAULT_FILTERS} facets={facets} onChange={onChange} onReset={onReset} />)
    await userEvent.click(screen.getByLabelText('무료만 보기'))
    expect(onChange).toHaveBeenCalledWith({ free: true })
    await userEvent.click(screen.getByRole('button', { name: '조건 초기화' }))
    expect(onReset).toHaveBeenCalled()
  })

  it('"/" 키를 누르면 검색창으로 포커스가 이동한다 (useRef)', async () => {
    render(<EventFilters filters={DEFAULT_FILTERS} facets={facets} onChange={vi.fn()} onReset={vi.fn()} />)
    expect(screen.getByLabelText('행사명 또는 장소 검색')).not.toHaveFocus()
    await userEvent.keyboard('/')
    expect(screen.getByLabelText('행사명 또는 장소 검색')).toHaveFocus()
  })

  it('모바일 필터 패널 토글 버튼이 aria-expanded 를 바꾼다', async () => {
    render(<EventFilters filters={DEFAULT_FILTERS} facets={facets} onChange={vi.fn()} onReset={vi.fn()} />)
    const toggle = screen.getByRole('button', { name: /필터/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
  })
})
