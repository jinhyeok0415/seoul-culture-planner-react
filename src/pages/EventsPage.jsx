import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import EventCard from '../components/EventCard'
import EventFilters from '../components/EventFilters'
import Pagination from '../components/Pagination'
import SyncButton from '../components/SyncButton'
import { EmptyState, ErrorMessage, SkeletonGrid } from '../components/StateMessage'
import { useAuth } from '../context/AuthContext'
import { useEventFacets, useEvents } from '../hooks/useEvents'
import { DEFAULT_FILTERS, PAGE_SIZE, filtersToParams, parseFilters } from '../lib/events'

export default function EventsPage() {
  const [params, setParams] = useSearchParams()
  const { user } = useAuth()
  const [reloadKey, setReloadKey] = useState(0)

  // 필터 상태의 원본은 URL 쿼리다. (새로고침·뒤로 가기·링크 공유가 모두 같은 결과를 보여준다)
  const filters = useMemo(() => parseFilters(params), [params])
  const { events, count, loading, error } = useEvents(filters, reloadKey)
  const facets = useEventFacets(reloadKey)

  const update = useCallback(
    (patch) => {
      setParams((prev) => {
        const current = parseFilters(prev)
        const next = { ...current, ...patch }
        // 조건이 바뀌면 1페이지부터, 페이지만 바뀌면 그대로
        if (!('page' in patch)) next.page = 1
        return filtersToParams(next)
      })
    },
    [setParams],
  )

  const reset = () => setParams(filtersToParams(DEFAULT_FILTERS))
  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE))
  const hasCondition = filtersToParams(filters).toString() !== ''

  const goPage = (page) => {
    update({ page })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <section className="container page">
      <header className="page-head">
        <h1>행사 찾기</h1>
        <p className="muted">서울시 문화행사 정보를 검색하고 조건으로 좁혀 보세요.</p>
      </header>

      <EventFilters filters={filters} facets={facets} onChange={update} onReset={reset} />

      <div className="result-bar" aria-live="polite">
        {!loading && !error && (
          <p>
            총 <strong>{count.toLocaleString()}</strong>건
            {count > 0 && (
              <span className="muted">
                {' '}
                · {filters.page} / {totalPages} 페이지
              </span>
            )}
          </p>
        )}
      </div>

      {loading && <SkeletonGrid />}
      {!loading && error && <ErrorMessage message={error} onRetry={() => setReloadKey((k) => k + 1)} />}
      {!loading && !error && events.length === 0 && (
        <EmptyState
          title="조건에 맞는 행사가 없습니다"
          message={hasCondition ? '검색어나 필터를 바꾸거나 조건을 초기화해 보세요.' : '아직 수집된 행사가 없습니다.'}
        >
          {hasCondition && (
            <button type="button" className="btn btn-outline" onClick={reset}>
              조건 초기화
            </button>
          )}
        </EmptyState>
      )}
      {!loading && !error && events.length > 0 && (
        <div className="event-grid">
          {events.map((ev) => (
            <EventCard key={ev.id} event={ev} />
          ))}
        </div>
      )}

      {!loading && !error && <Pagination page={filters.page} totalPages={totalPages} onChange={goPage} />}

      <footer className="sync-box">
        <p className="muted">데이터 출처: 서울 열린데이터광장 · 문화행사 정보</p>
        {user ? <SyncButton onDone={() => setReloadKey((k) => k + 1)} /> : <p className="field-hint">로그인하면 최신 데이터를 직접 가져올 수 있습니다.</p>}
      </footer>
    </section>
  )
}
