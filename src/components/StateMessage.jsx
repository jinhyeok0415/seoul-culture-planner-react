// 모든 데이터 요청의 3가지 상태(로딩 / 오류 / 빈 결과)를 같은 모양으로 보여준다.

export function Loading({ label = '불러오는 중입니다…' }) {
  return (
    <div className="state" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  )
}

export function ErrorMessage({ message, onRetry }) {
  return (
    <div className="state state-error" role="alert">
      <p className="state-title">문제가 발생했습니다</p>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-outline" onClick={onRetry}>
          다시 시도
        </button>
      )}
    </div>
  )
}

export function EmptyState({ title, message, children }) {
  return (
    <div className="state state-empty">
      <p className="state-title">{title}</p>
      {message && <p>{message}</p>}
      {children}
    </div>
  )
}

export function SkeletonGrid({ count = 8 }) {
  return (
    <div className="event-grid" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div className="card skeleton-card" key={i}>
          <div className="skeleton poster-skel" />
          <div className="skeleton line" />
          <div className="skeleton line short" />
        </div>
      ))}
    </div>
  )
}
