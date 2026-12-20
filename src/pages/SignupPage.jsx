import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { validateEmail, validateNickname, validatePassword, validatePasswordConfirm } from '../lib/validators'

export default function SignupPage() {
  const { user, signUp } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({ email: '', nickname: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [busy, setBusy] = useState(false)
  const [needsConfirm, setNeedsConfirm] = useState(false)

  if (user) return <Navigate to="/events" replace />

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = {
      email: validateEmail(form.email),
      nickname: validateNickname(form.nickname),
      password: validatePassword(form.password),
      confirm: validatePasswordConfirm(form.password, form.confirm),
    }
    setErrors(next)
    setSubmitError('')
    if (Object.values(next).some(Boolean)) return

    setBusy(true)
    try {
      const data = await signUp(form)
      // 이메일 확인이 꺼져 있으면 세션이 바로 생겨 자동 로그인된다. 켜져 있으면 안내 화면을 보여준다.
      if (data.session) navigate('/events', { replace: true })
      else setNeedsConfirm(true)
    } catch (err) {
      setSubmitError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (needsConfirm) {
    return (
      <section className="container auth-page">
        <div className="card auth-card">
          <h1>메일을 확인해 주세요</h1>
          <p>
            <strong>{form.email}</strong> 로 인증 메일을 보냈습니다. 메일의 링크를 누르면 가입이 완료됩니다.
          </p>
          <Link to="/login" className="btn btn-primary btn-block">
            로그인 화면으로
          </Link>
        </div>
      </section>
    )
  }

  const field = (key, label, type, autoComplete, hint) => (
    <label className="field">
      <span>{label}</span>
      <input
        type={type}
        className="input"
        autoComplete={autoComplete}
        value={form[key]}
        onChange={set(key)}
        aria-invalid={Boolean(errors[key])}
      />
      {errors[key] ? <small className="field-error">{errors[key]}</small> : hint && <small className="field-hint">{hint}</small>}
    </label>
  )

  return (
    <section className="container auth-page">
      <div className="card auth-card">
        <h1>회원가입</h1>
        <p className="muted">1분이면 끝나요. 가입하면 마음에 드는 행사를 내 일정에 담을 수 있습니다.</p>

        <form onSubmit={handleSubmit} noValidate>
          {field('email', '이메일', 'email', 'email')}
          {field('nickname', '닉네임', 'text', 'nickname', '1~20자')}
          {field('password', '비밀번호', 'password', 'new-password', '8자 이상, 영문과 숫자를 모두 포함')}
          {field('confirm', '비밀번호 확인', 'password', 'new-password')}

          {submitError && (
            <p className="form-error" role="alert">
              {submitError}
            </p>
          )}

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? '가입 중…' : '가입하기'}
          </button>
        </form>

        <p className="auth-switch">
          이미 계정이 있나요? <Link to="/login">로그인</Link>
        </p>
      </div>
    </section>
  )
}
