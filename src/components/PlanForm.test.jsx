import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import PlanForm from './PlanForm'

const event = { start_date: '2026-12-10', end_date: '2026-12-20' }

describe('PlanForm (일정 등록·수정 폼)', () => {
  it('행사 기간 밖 방문일이면 오류를 보여주고 저장하지 않는다', async () => {
    const onSubmit = vi.fn()
    render(<PlanForm event={event} submitLabel="일정에 담기" onSubmit={onSubmit} />)
    const date = screen.getByLabelText('방문 예정일 (선택)')
    await userEvent.clear(date)
    date.focus()
    await userEvent.type(date, '2026-12-25')
    await userEvent.click(screen.getByRole('button', { name: '일정에 담기' }))
    expect(screen.getByText(/행사 기간/)).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('메모가 500자를 넘으면 글자 수와 함께 오류를 보여준다', async () => {
    const onSubmit = vi.fn()
    render(<PlanForm event={event} submitLabel="저장" onSubmit={onSubmit} />)
    const memo = screen.getByLabelText(/메모/)
    await userEvent.click(memo)
    await userEvent.paste('가'.repeat(501))
    await userEvent.click(screen.getByRole('button', { name: '저장' }))
    expect(screen.getByText(/500자 이하/)).toHaveTextContent('501자')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('글자 수 안내가 입력에 따라 갱신된다', async () => {
    render(<PlanForm event={event} submitLabel="저장" onSubmit={vi.fn()} />)
    expect(screen.getByText('0 / 500자')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText(/메모/), '한글메모')
    expect(screen.getByText('4 / 500자')).toBeInTheDocument()
  })

  it('방문일 없이 메모만 입력해도 저장된다 (visit_date 는 null, 한글 메모 앞뒤 공백 제거)', async () => {
    const onSubmit = vi.fn().mockResolvedValue()
    render(<PlanForm event={event} submitLabel="일정에 담기" onSubmit={onSubmit} />)
    await userEvent.type(screen.getByLabelText(/메모/), '  친구와 관람  ')
    await userEvent.click(screen.getByRole('button', { name: '일정에 담기' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ visit_date: null, memo: '친구와 관람' }))
  })

  it('저장이 실패하면 오류 안내를 보여주고 버튼이 다시 활성화된다', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('저장하지 못했습니다. 잠시 후 다시 시도해 주세요.'))
    render(<PlanForm event={event} submitLabel="일정에 담기" onSubmit={onSubmit} />)
    await userEvent.click(screen.getByRole('button', { name: '일정에 담기' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('저장하지 못했습니다')
    expect(screen.getByRole('button', { name: '일정에 담기' })).toBeEnabled()
  })

  it('수정 모드에서는 기존 값이 채워져 있고 취소 버튼이 동작한다', async () => {
    const onCancel = vi.fn()
    render(
      <PlanForm
        event={event}
        initial={{ visit_date: '2026-12-15', memo: '기존 메모' }}
        submitLabel="수정 저장"
        onSubmit={vi.fn()}
        onCancel={onCancel}
      />,
    )
    expect(screen.getByLabelText('방문 예정일 (선택)')).toHaveValue('2026-12-15')
    expect(screen.getByLabelText(/메모/)).toHaveValue('기존 메모')
    await userEvent.click(screen.getByRole('button', { name: '취소' }))
    expect(onCancel).toHaveBeenCalled()
  })
})
