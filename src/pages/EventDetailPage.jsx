import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import FavoriteButton from '../components/FavoriteButton'
import PlanForm from '../components/PlanForm'
import Poster from '../components/Poster'
import ReviewBox from '../components/ReviewBox'
import { EmptyState, ErrorMessage, Loading } from '../components/StateMessage'
import { useAuth } from '../context/AuthContext'
import { useEvent } from '../hooks/useEvents'
import { useEventFavorite } from '../hooks/useFavorites'
import { useEventPlan } from '../hooks/usePlans'
import { useEventReview } from '../hooks/useReviews'
import { PLAN_STATUS, formatPeriod, getEventStatus } from '../lib/format'

function Info({ label, children }) {
  if (!children) return null
  return (
    <div className="info-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

export default function EventDetailPage() {
  const { id } = useParams()
  const location = useLocation()
  const { user } = useAuth()
  const { event, loading, error } = useEvent(id)
  const { plan, loading: planLoading, error: planError, createPlan } = useEventPlan(id, Boolean(user))
  const { favorite, loading: favLoading, error: favError, toggle: toggleFavorite } = useEventFavorite(id, Boolean(user))
  const {
    review,
    loading: reviewLoading,
    error: reviewError,
    saveReview,
    deleteReview,
  } = useEventReview(id, Boolean(user))
  const [adding, setAdding] = useState(false)

  if (loading) return <Loading />
  if (error) return <div className="container page"><ErrorMessage message={error} /></div>
  if (!event) {
    return (
      <div className="container page">
        <EmptyState title="행사를 찾을 수 없습니다" message="삭제되었거나 잘못된 주소입니다.">
          <Link to="/events" className="btn btn-primary">
            행사 목록으로
          </Link>
        </EmptyState>
      </div>
    )
  }

  const status = getEventStatus(event.start_date, event.end_date)

  const handleCreate = async (values) => {
    await createPlan(values)
    setAdding(false)
  }

  return (
    <section className="container page detail">
      <Link to="/events" className="back-link">
        ← 행사 목록
      </Link>

      <div className="detail-grid">
        <div className="detail-poster card">
          <Poster src={event.image_url} title={event.title} category={event.category} />
        </div>

        <div className="detail-main">
          <p className="event-meta">
            {event.category} · {event.district}
          </p>
          <h1>{event.title}</h1>
          <div className="chip-row">
            <span className={`chip chip-status chip-${status.key}`}>{status.label}</span>
            {event.is_free && <span className="chip chip-free">무료</span>}
          </div>

          <dl className="info">
            <Info label="기간">{formatPeriod(event.start_date, event.end_date)}</Info>
            <Info label="시간">{event.run_time}</Info>
            <Info label="장소">{event.place}</Info>
            <Info label="요금">{event.fee_text}</Info>
            <Info label="대상">{event.target}</Info>
            <Info label="주최">{event.org_name}</Info>
            <Info label="출연">{event.performer}</Info>
          </dl>

          {event.link_url && (
            <a className="btn btn-outline" href={event.link_url} target="_blank" rel="noreferrer">
              공식 안내 페이지 ↗
            </a>
          )}

          {user && !favLoading && !favError && <FavoriteButton favorite={favorite} onToggle={toggleFavorite} />}

          <div className="card plan-box">
            <h2>내 일정</h2>
            {!user && (
              <>
                <p className="muted">로그인하면 이 행사를 내 일정에 담고 메모를 남길 수 있습니다.</p>
                <Link to="/login" state={{ from: location.pathname }} className="btn btn-primary">
                  로그인하고 일정에 담기
                </Link>
              </>
            )}
            {user && planLoading && <Loading label="내 일정을 확인하는 중…" />}
            {user && !planLoading && planError && <p className="form-error" role="alert">{planError}</p>}
            {user && !planLoading && !planError && plan && (
              <>
                <p>
                  이미 내 일정에 담긴 행사입니다.{' '}
                  <span className={`chip chip-plan-${plan.status.toLowerCase()}`}>{PLAN_STATUS[plan.status].label}</span>
                </p>
                <Link to="/my/plans" className="btn btn-outline">
                  내 일정에서 수정하기
                </Link>
              </>
            )}
            {user && !planLoading && !planError && !plan && !adding && (
              <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
                내 일정에 담기
              </button>
            )}
            {user && !planLoading && !planError && !plan && adding && (
              <PlanForm event={event} submitLabel="일정에 담기" onSubmit={handleCreate} onCancel={() => setAdding(false)} />
            )}
          </div>

          <ReviewBox
            user={user}
            review={review}
            loading={reviewLoading}
            error={reviewError}
            onSave={saveReview}
            onDelete={deleteReview}
            fromPath={location.pathname}
          />
        </div>
      </div>

      {(event.description || event.program) && (
        <div className="card detail-text">
          {event.description && (
            <>
              <h2>안내</h2>
              <p>{event.description}</p>
            </>
          )}
          {event.program && (
            <>
              <h2>프로그램</h2>
              <p>{event.program}</p>
            </>
          )}
        </div>
      )}
    </section>
  )
}
