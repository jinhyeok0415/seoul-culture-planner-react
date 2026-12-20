import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, nickname, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const close = () => setOpen(false)

  const handleSignOut = async () => {
    close()
    try {
      await signOut()
      navigate('/')
    } catch (e) {
      window.alert(e.message)
    }
  }

  return (
    <header className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="brand" onClick={close}>
          <span className="brand-mark" aria-hidden="true" />
          서울결
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-label="메뉴 열기"
          aria-expanded={open}
          aria-controls="nav-menu"
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>

        <nav id="nav-menu" className={`nav-menu ${open ? 'open' : ''}`} aria-label="주 메뉴">
          <NavLink to="/events" onClick={close}>
            행사 찾기
          </NavLink>
          {user && (
            <>
              <NavLink to="/my/plans" onClick={close}>
                내 일정
              </NavLink>
              <NavLink to="/my/favorites" onClick={close}>
                내 찜
              </NavLink>
              <NavLink to="/my/reviews" onClick={close}>
                내 후기
              </NavLink>
            </>
          )}
          <span className="nav-spacer" />
          {user ? (
            <>
              <span className="nav-user">{nickname}님</span>
              <button type="button" className="btn btn-outline" onClick={handleSignOut}>
                로그아웃
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline" onClick={close}>
                로그인
              </Link>
              <Link to="/signup" className="btn btn-primary" onClick={close}>
                회원가입
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
