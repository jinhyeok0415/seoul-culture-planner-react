import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import ProtectedRoute from './ProtectedRoute'

const auth = vi.hoisted(() => ({ value: null }))
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth.value }))

function LoginProbe() {
  const { state } = useLocation()
  return <p>로그인 화면 from={state?.from} reason={state?.reason}</p>
}

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<LoginProbe />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/my/plans" element={<p>내 일정 화면</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )

describe('ProtectedRoute (비로그인 접근 차단)', () => {
  it('세션 확인 중에는 로딩 표시만 하고 화면도 로그인으로도 보내지 않는다', () => {
    auth.value = { user: null, loading: true }
    renderAt('/my/plans')
    expect(screen.getByRole('status')).toHaveTextContent('로그인 상태를 확인')
    expect(screen.queryByText('내 일정 화면')).not.toBeInTheDocument()
  })

  it('로그인하지 않았으면 로그인 화면으로 보내고, 돌아올 주소를 함께 전달한다', () => {
    auth.value = { user: null, loading: false }
    renderAt('/my/plans')
    expect(screen.queryByText('내 일정 화면')).not.toBeInTheDocument()
    expect(screen.getByText(/로그인 화면/)).toHaveTextContent('from=/my/plans reason=protected')
  })

  it('로그인했으면 보호된 화면을 보여준다', () => {
    auth.value = { user: { id: 'u1' }, loading: false }
    renderAt('/my/plans')
    expect(screen.getByText('내 일정 화면')).toBeInTheDocument()
  })
})
