import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import LoginPage from './LoginPage'

const auth = vi.hoisted(() => ({ value: null }))
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth.value }))

function renderLogin(state) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/login', state }]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/events" element={<p>행사 목록 화면</p>} />
        <Route path="/my/plans" element={<p>내 일정 화면</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('LoginPage', () => {
  let signIn
  beforeEach(() => {
    signIn = vi.fn()
    auth.value = { user: null, signIn }
  })

  it('빈 입력으로 제출하면 오류 메시지를 보여주고 로그인을 호출하지 않는다', async () => {
    renderLogin()
    await userEvent.click(screen.getByRole('button', { name: '로그인' }))
    expect(screen.getByText('이메일을 입력해 주세요.')).toBeInTheDocument()
    expect(screen.getByText('비밀번호를 입력해 주세요.')).toBeInTheDocument()
    expect(signIn).not.toHaveBeenCalled()
  })

  it('이메일 형식이 틀리면 형식 오류를 보여준다', async () => {
    renderLogin()
    await userEvent.type(screen.getByLabelText('이메일'), 'not-email')
    await userEvent.type(screen.getByLabelText('비밀번호'), 'abc12345')
    await userEvent.click(screen.getByRole('button', { name: '로그인' }))
    expect(screen.getByText(/올바른 이메일 형식/)).toBeInTheDocument()
    expect(signIn).not.toHaveBeenCalled()
  })

  it('로그인에 실패하면 서버 안내 문구를 표시한다 (잘못된 비밀번호)', async () => {
    signIn.mockRejectedValue(new Error('이메일 또는 비밀번호가 올바르지 않습니다.'))
    renderLogin()
    await userEvent.type(screen.getByLabelText('이메일'), 'a@b.com')
    await userEvent.type(screen.getByLabelText('비밀번호'), 'wrong1234')
    await userEvent.click(screen.getByRole('button', { name: '로그인' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('이메일 또는 비밀번호가 올바르지 않습니다.')
    expect(screen.getByRole('button', { name: '로그인' })).toBeEnabled() // 다시 시도할 수 있어야 한다
  })

  it('로그인에 성공하면 행사 목록으로 이동한다', async () => {
    signIn.mockResolvedValue({})
    renderLogin()
    await userEvent.type(screen.getByLabelText('이메일'), 'a@b.com')
    await userEvent.type(screen.getByLabelText('비밀번호'), 'Test1234!')
    await userEvent.click(screen.getByRole('button', { name: '로그인' }))
    await waitFor(() => expect(screen.getByText('행사 목록 화면')).toBeInTheDocument())
    expect(signIn).toHaveBeenCalledWith({ email: 'a@b.com', password: 'Test1234!' })
  })

  it('보호된 페이지에서 넘어왔다면 안내 문구를 보여주고, 성공 후 원래 주소로 돌아간다', async () => {
    signIn.mockResolvedValue({})
    renderLogin({ from: '/my/plans', reason: 'protected' })
    expect(screen.getByText(/로그인이 필요한 페이지/)).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('이메일'), 'a@b.com')
    await userEvent.type(screen.getByLabelText('비밀번호'), 'Test1234!')
    await userEvent.click(screen.getByRole('button', { name: '로그인' }))
    await waitFor(() => expect(screen.getByText('내 일정 화면')).toBeInTheDocument())
  })

  it('이미 로그인한 사용자는 로그인 화면 대신 행사 목록으로 보낸다', () => {
    auth.value = { user: { id: 'u1' }, signIn }
    renderLogin()
    expect(screen.getByText('행사 목록 화면')).toBeInTheDocument()
  })
})
