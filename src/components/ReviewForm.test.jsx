import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import ReviewForm from './ReviewForm'

describe('ReviewForm', () => {
  it('별점 없이 제출하면 오류를 보이고 onSubmit 을 부르지 않는다', async () => {
    const onSubmit = vi.fn()
    render(<ReviewForm submitLabel="후기 등록" onSubmit={onSubmit} />)
    fireEvent.click(screen.getByRole('button', { name: '후기 등록' }))
    expect(await screen.findByText('별점을 1~5점 중에서 선택해 주세요.')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('한줄평이 300자를 넘으면 오류 문구를 보인다', async () => {
    const onSubmit = vi.fn()
    render(<ReviewForm submitLabel="후기 등록" onSubmit={onSubmit} />)
    fireEvent.click(screen.getByRole('radio', { name: '4점' }))
    fireEvent.change(screen.getByLabelText(/한줄평/), { target: { value: '가'.repeat(301) } })
    fireEvent.click(screen.getByRole('button', { name: '후기 등록' }))
    expect(await screen.findByText(/300자 이하/)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('정상 입력은 공백을 정리해 onSubmit 에 전달한다 (한글)', async () => {
    const onSubmit = vi.fn().mockResolvedValue()
    render(<ReviewForm submitLabel="후기 등록" onSubmit={onSubmit} />)
    fireEvent.click(screen.getByRole('radio', { name: '5점' }))
    fireEvent.change(screen.getByLabelText(/한줄평/), { target: { value: '  정말 좋았어요  ' } })
    fireEvent.click(screen.getByRole('button', { name: '후기 등록' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ rating: 5, comment: '정말 좋았어요' }))
  })

  it('저장이 실패하면 서버 오류 메시지를 표시한다', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('후기를 저장하지 못했습니다.'))
    render(<ReviewForm submitLabel="후기 등록" onSubmit={onSubmit} />)
    fireEvent.click(screen.getByRole('radio', { name: '3점' }))
    fireEvent.click(screen.getByRole('button', { name: '후기 등록' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('후기를 저장하지 못했습니다.')
  })

  it('수정 모드는 기존 값으로 채워진다', () => {
    render(<ReviewForm initial={{ rating: 2, comment: '무난' }} submitLabel="후기 수정" onSubmit={vi.fn()} />)
    expect(screen.getByRole('radio', { name: '2점' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByLabelText(/한줄평/)).toHaveValue('무난')
  })
})
