import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Loading } from './StateMessage'

// 로그인하지 않은 사용자가 전용 페이지에 들어오면 로그인 화면으로 보낸다. (돌아올 주소는 state 로 전달)
export default function ProtectedRoute() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Loading label="로그인 상태를 확인하는 중입니다…" />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search, reason: 'protected' }} />
  return <Outlet />
}
