import { useState } from 'react'
import { Link } from 'react-router-dom'
import Poster from '../components/Poster'
import ReviewForm from '../components/ReviewForm'
import StarRating from '../components/StarRating'
import { EmptyState, ErrorMessage, Loading } from '../components/StateMessage'
import { useReviews } from '../hooks/useReviews'
import { formatPeriod } from '../lib/format'

function ReviewItem({ review, onUpdate, onRemove }) {
  const ev = review.events
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  const handleRemove = async () => {
    setBusy(true)
    setActionError('')
    try {
      await onRemove(review.id)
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
        <p className="event-meta">
          {ev.category} · {ev.district}
        </p>
        <h3 className="event-title">
          <Link to={`/events/${ev.id}`}>{ev.title}</Link>
        </h3>
        <p className="event-date">행사 기간 {formatPeriod(ev.start_date, ev.end_date)}</p>

        {editing ? (
          <ReviewForm
            initial={review}
            submitLabel="후기 수정"
            onSubmit={async (values) => {
              await onUpdate(review.id, values)
              setEditing(false)
            }}
            onCancel={() => setEditing(false)}
          />
        ) : (
          <>
            <StarRating value={review.rating} />
            {review.comment && <p className="plan-memo">{review.comment}</p>}
            {actionError && <p className="form-error" role="alert">{actionError}</p>}
            {confirming ? (
              <div className="confirm" role="alertdialog" aria-label="후기 삭제 확인">
                <p>이 후기를 삭제할까요? 되돌릴 수 없습니다.</p>
                <div className="form-actions">
                  <button type="button" className="btn btn-danger" disabled={busy} onClick={handleRemove}>
                    {busy ? '삭제 중…' : '삭제'}
                  </button>
                  <button type="button" className="btn btn-outline" disabled={busy} onClick={() => setConfirming(false)}>
                    취소
                  </button>
                </div>
              </div>
            ) : (
              <div className="form-actions">
                <button type="button" className="btn btn-outline" onClick={() => setEditing(true)}>
                  수정
                </button>
                <button type="button" className="btn btn-ghost danger" onClick={() => setConfirming(true)}>
                  삭제
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </li>
  )
}

export default function MyReviewsPage() {
  const { reviews, loading, error, reload, updateReview, removeReview } = useReviews()

  return (
    <section className="container page">
      <header className="page-head">
        <h1>내 후기</h1>
        <p className="muted">다녀온 행사에 남긴 별점과 한줄평입니다.</p>
      </header>

      {loading && <Loading label="내 후기를 불러오는 중…" />}
      {!loading && error && <ErrorMessage message={error} onRetry={reload} />}
      {!loading && !error && reviews.length === 0 && (
        <EmptyState title="아직 남긴 후기가 없어요" message="행사 상세에서 별점과 한줄평을 남겨 보세요.">
          <Link to="/events" className="btn btn-primary">
            행사 찾으러 가기
          </Link>
        </EmptyState>
      )}
      {!loading && !error && reviews.length > 0 && (
        <ul className="plan-list">
          {reviews.map((r) => (
            <ReviewItem key={r.id} review={r} onUpdate={updateReview} onRemove={removeReview} />
          ))}
        </ul>
      )}
    </section>
  )
}
