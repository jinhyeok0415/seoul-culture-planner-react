import { useState } from 'react'
import { Link } from 'react-router-dom'
import Poster from '../components/Poster'
import { EmptyState, ErrorMessage, Loading } from '../components/StateMessage'
import { useFavorites } from '../hooks/useFavorites'
import { formatPeriod, getEventStatus } from '../lib/format'

function FavoriteItem({ favorite, onRemove }) {
  const ev = favorite.events
  const status = getEventStatus(ev.start_date, ev.end_date)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  const handleRemove = async () => {
    setBusy(true)
    setActionError('')
    try {
      await onRemove(favorite.id)
    } catch (e) {
      setActionError(e.message)
      setBusy(false)
    }
  }

  return (
    <li className="card plan-item">
      <Link to={`/events/${ev.id}`} className="plan-thumb">
        <Poster src={ev.image_url} title={ev.title} category={ev.category} />
      </Link>
      <div className="plan-content">
        <div className="chip-row">
          <span className={`chip chip-status chip-${status.key}`}>{status.label}</span>
          {ev.is_free && <span className="chip chip-free">무료</span>}
          <span className="event-meta">
            {ev.category} · {ev.district}
          </span>
        </div>
        <h3 className="event-title">
          <Link to={`/events/${ev.id}`}>{ev.title}</Link>
        </h3>
        <p className="event-date">{formatPeriod(ev.start_date, ev.end_date)}</p>
        <p className="event-place">{ev.place || '장소 정보 없음'}</p>
        {actionError && <p className="form-error" role="alert">{actionError}</p>}
        <div className="form-actions">
          <Link to={`/events/${ev.id}`} className="btn btn-outline">
            상세 보기
          </Link>
          <button type="button" className="btn btn-ghost danger" disabled={busy} onClick={handleRemove}>
            {busy ? '해제 중…' : '찜 해제'}
          </button>
        </div>
      </div>
    </li>
  )
}

export default function MyFavoritesPage() {
  const { favorites, loading, error, reload, removeFavorite } = useFavorites()

  return (
    <section className="container page">
      <header className="page-head">
        <h1>내 찜</h1>
        <p className="muted">관심 있는 행사를 모아 두고 나중에 다시 확인하세요.</p>
      </header>

      {loading && <Loading label="찜 목록을 불러오는 중…" />}
      {!loading && error && <ErrorMessage message={error} onRetry={reload} />}
      {!loading && !error && favorites.length === 0 && (
        <EmptyState title="아직 찜한 행사가 없어요" message="행사 상세에서 ♡ 찜하기를 눌러 보세요.">
          <Link to="/events" className="btn btn-primary">
            행사 찾으러 가기
          </Link>
        </EmptyState>
      )}
      {!loading && !error && favorites.length > 0 && (
        <ul className="plan-list">
          {favorites.map((f) => (
            <FavoriteItem key={f.id} favorite={f} onRemove={removeFavorite} />
          ))}
        </ul>
      )}
    </section>
  )
}
