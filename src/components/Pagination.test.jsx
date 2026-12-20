import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import Pagination, { pageWindow } from './Pagination'

describe('pageWindow', () => {
  it('현재 페이지 주변 최대 5개 번호를 계산한다', () => {
    expect(pageWindow(1, 22)).toEqual([1, 2, 3, 4, 5])
    expect(pageWindow(10, 22)).toEqual([8, 9, 10, 11, 12])
    expect(pageWindow(22, 22)).toEqual([18, 19, 20, 21, 22])
    expect(pageWindow(1, 3)).toEqual([1, 2, 3])
  })
})

describe('Pagination', () => {
  it('페이지가 1개 이하면 아무것도 그리지 않는다', () => {
    const { container } = render(<Pagination page={1} totalPages={1} onChange={vi.fn()} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('첫 페이지에서는 이전 버튼이, 마지막 페이지에서는 다음 버튼이 비활성화된다', () => {
    const { rerender } = render(<Pagination page={1} totalPages={5} onChange={vi.fn()} />)
    expect(screen.getByRole('button', { name: '이전' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '다음' })).toBeEnabled()
    rerender(<Pagination page={5} totalPages={5} onChange={vi.fn()} />)
    expect(screen.getByRole('button', { name: '다음' })).toBeDisabled()
  })

  it('현재 페이지에 aria-current 를 표시하고, 클릭하면 해당 번호로 onChange 를 호출한다', async () => {
    const onChange = vi.fn()
    render(<Pagination page={3} totalPages={10} onChange={onChange} />)
    expect(screen.getByRole('button', { name: '3' })).toHaveAttribute('aria-current', 'page')
    await userEvent.click(screen.getByRole('button', { name: '4' }))
    expect(onChange).toHaveBeenCalledWith(4)
    await userEvent.click(screen.getByRole('button', { name: '이전' }))
    expect(onChange).toHaveBeenCalledWith(2)
  })
})
