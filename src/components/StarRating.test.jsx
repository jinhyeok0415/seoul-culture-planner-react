import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import StarRating from './StarRating'

describe('StarRating', () => {
  it('읽기 전용에서는 점수를 접근성 라벨로 알려 준다', () => {
    render(<StarRating value={4} />)
    expect(screen.getByRole('img', { name: '별점 5점 만점에 4점' })).toBeInTheDocument()
  })

  it('입력 모드에서 별을 누르면 onChange 가 해당 점수로 호출된다', () => {
    const onChange = vi.fn()
    render(<StarRating value={2} onChange={onChange} />)
    fireEvent.click(screen.getByRole('radio', { name: '5점' }))
    expect(onChange).toHaveBeenCalledWith(5)
    expect(screen.getByRole('radio', { name: '2점' })).toHaveAttribute('aria-checked', 'true')
  })
})
