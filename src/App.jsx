import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import { EmptyState } from './components/StateMessage'
import { AuthProvider } from './context/AuthContext'
import { isConfigured } from './lib/supabase'
import EventDetailPage from './pages/EventDetailPage'
import EventsPage from './pages/EventsPage'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import MyFavoritesPage from './pages/MyFavoritesPage'
import MyPlansPage from './pages/MyPlansPage'
import MyReviewsPage from './pages/MyReviewsPage'
import SignupPage from './pages/SignupPage'

function NotFound() {
  return (
    <div className="container page">
      <EmptyState title="페이지를 찾을 수 없습니다" message="주소를 다시 확인해 주세요.">
        <Link to="/" className="btn btn-primary">
          홈으로
        </Link>
      </EmptyState>
    </div>
  )
}

export default function App() {
  if (!isConfigured) {
    return (
      <div className="container page">
        <EmptyState
          title="환경 변수가 설정되지 않았습니다"
          message=".env.example 을 .env 로 복사한 뒤 VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY 를 입력하고 다시 실행하세요."
        />
      </div>
    )
  }

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <Navbar />
        <main>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/events/:id" element={<EventDetailPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/my/plans" element={<MyPlansPage />} />
              <Route path="/my/favorites" element={<MyFavoritesPage />} />
              <Route path="/my/reviews" element={<MyReviewsPage />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <footer className="site-footer">
          <div className="container">서울결 · 데이터 출처: 서울 열린데이터광장 · 대진대학교 기말 프로젝트</div>
        </footer>
      </AuthProvider>
    </BrowserRouter>
  )
}
