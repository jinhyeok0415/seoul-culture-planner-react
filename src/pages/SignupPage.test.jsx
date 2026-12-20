import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import SignupPage from './SignupPage'

const auth = vi.hoisted(() => ({ value: null }))
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth.value }))

const renderSignup = () =>
  render(
    <MemoryRouter initialEntries={['/signup']}>
      <Routes>
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/events" element={<p>행사 목록 화면</p>} />
        <Route path="/login" element={<p>로그인 화면</p>} />
      </Routes>
    </MemoryRouter>,
  )

async function fill({ email = 'new@user.com', nickname = '서울러', password = 'Test1234!', confirm = 'Test1234!' } = {}) {
  const pw = document.querySelectorAll('input[autocomplete="new-password"]')
  await userEvent.type(screen.getByLabelText(/^이메일/), email)
  await userEvent.type(screen.getByLabelText(/^닉네임/), nickname)
  await userEvent.type(pw[0], password)
  await userEvent.type(pw[1], confirm)
}
const submit = () => userEvent.click(screen.getByRole('button', { name: '가입하기' }))

describe('SignupPage', () => {
  let signUp
  beforeEach(() => {
    signUp = vi.fn()
    auth.value = { user: null, signUp }
  })

  it('빈 입력이면 4개 필드 모두 오류를 보여준다', async () => {
    renderSignup()
    await submit()
    expect(screen.getByText('이메일을 입력해 주세요.')).toBeInTheDocument()
    expect(screen.getByText('닉네임을 입력해 주세요.')).toBeInTheDocument()
    expect(screen.getByText('비밀번호를 입력해 주세요.')).toBeInTheDocument()
    expect(screen.getByText('비밀번호 확인을 입력해 주세요.')).toBeInTheDocument()
    expect(signUp).not.toHaveBeenCalled()
  })

  it('비밀번호 규칙 위반(영문만)과 확인 불일치를 알려준다', async () => {
    renderSignup()
    await fill({ password: 'abcdefgh', confirm: 'abcdefgz' })
    await submit()
    expect(screen.getByText(/영문과 숫자를 모두 포함해야/)).toBeInTheDocument()
    expect(screen.getByText('비밀번호가 일치하지 않습니다.')).toBeInTheDocument()
    expect(signUp).not.toHaveBeenCalled()
  })

  it('중복 가입이면 서버 안내 문구를 보여준다', async () => {
    signUp.mockRejectedValue(new Error('이미 가입된 이메일입니다. 로그인해 주세요.'))
    renderSignup()
    await fill()
    await submit()
    expect(await screen.findByRole('alert')).toHaveTextContent('이미 가입된 이메일')
  })

  it('가입에 성공하면(세션 있음) 행사 목록으로 이동한다', async () => {
    signUp.mockResolvedValue({ session: { access_token: 't' } })
    renderSignup()
    await fill({ nickname: '한글닉네임' })
    await submit()
    await waitFor(() => expect(screen.getByText('행사 목록 화면')).toBeInTheDocument())
    expect(signUp).toHaveBeenCalledWith(expect.objectContaining({ email: 'new@user.com', nickname: '한글닉네임' }))
  })

  it('이메일 확인이 필요한 설정이면(세션 없음) 메일 확인 안내를 보여준다', async () => {
    signUp.mockResolvedValue({ session: null })
    renderSignup()
    await fill()
    await submit()
    expect(await screen.findByText('메일을 확인해 주세요')).toBeInTheDocument()
  })
})
