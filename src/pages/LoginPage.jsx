import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { validateEmail } from '../lib/validators'

export default function LoginPage() {
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from || '/events'

  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={from} replace />

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = {
      email: validateEmail(form.email),
      password: form.password ? '' : '비밀번호를 입력해 주세요.',
    }
    setErrors(next)
    setSubmitError('')
    if (next.email || next.password) return

    setBusy(true)
    try {
      await signIn(form)
      navigate(from, { replace: true })
    } catch (err) {
      setSubmitError(err.message)
      setBusy(false)
    }
  }

  return (
    <section className="container auth-page">
      <div className="card auth-card">
        <h1>로그인</h1>
        <p className="muted">내 일정과 관심 행사를 관리하려면 로그인해 주세요.</p>

        {location.state?.reason === 'protected' && (
          <p className="notice" role="status">
            로그인이 필요한 페이지입니다. 로그인하면 원래 보던 화면으로 돌아갑니다.
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <label className="field">
            <span>이메일</span>
            <input
              type="email"
              className="input"
              autoComplete="email"
              value={form.email}
              onChange={set('email')}
              aria-invalid={Boolean(errors.email)}
            />
            {errors.email && <small className="field-error">{errors.email}</small>}
          </label>
          <label className="field">
            <span>비밀번호</span>
            <input
              type="password"
              className="input"
              autoComplete="current-password"
              value={form.password}
              onChange={set('password')}
              aria-invalid={Boolean(errors.password)}
            />
            {errors.password && <small className="field-error">{errors.password}</small>}
          </label>

          {submitError && (
            <p className="form-error" role="alert">
              {submitError}
            </p>
          )}

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? '로그인 중…' : '로그인'}
          </button>
        </form>

        <p className="auth-switch">
          아직 계정이 없나요? <Link to="/signup">회원가입</Link>
        </p>
      </div>
    </section>
  )
}
