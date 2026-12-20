import { Link } from 'react-router-dom'
import Poster from '../components/Poster'
import { useAuth } from '../context/AuthContext'
import { useHomeData } from '../hooks/useHomeData'
import { daysUntil, formatPeriod } from '../lib/format'

const STEPS = [
  { n: '01', title: '찾는다', text: '분류·자치구·무료 여부로 서울의 전시, 공연, 축제를 좁혀 봅니다.' },
  { n: '02', title: '담는다', text: '마음에 드는 행사를 내 일정에 담고 방문 예정일과 메모를 남깁니다.' },
  { n: '03', title: '다녀온다', text: '다녀온 행사는 상태를 바꿔 두고 나만의 문화생활 기록으로 모읍니다.' },
]

export default function HomePage() {
  const { user } = useAuth()
  const { stats, featured, loading, error } = useHomeData()

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <p className="eyebrow">서울 문화행사 플래너</p>
            <h1>
              이번 주말, <br />
              서울에서 뭐 볼까?
            </h1>
            <p className="hero-sub">서울시 공공데이터로 지금 열리는 전시·공연·축제를 찾고, 내 일정으로 담아 두세요.</p>
            <div className="hero-actions">
              <Link to="/events" className="btn btn-primary btn-lg">
                행사 둘러보기
              </Link>
              {!user && (
                <Link to="/signup" className="btn btn-outline btn-lg">
                  무료로 시작하기
                </Link>
              )}
            </div>

            {stats && (
              <dl className="stats">
                <div>
                  <dt>진행중·예정</dt>
                  <dd>{stats.current.toLocaleString()}</dd>
                </div>
                <div>
                  <dt>지금 진행중</dt>
                  <dd>{stats.ongoing.toLocaleString()}</dd>
                </div>
                <div>
                  <dt>무료 행사</dt>
                  <dd>{stats.free.toLocaleString()}</dd>
                </div>
              </dl>
            )}
          </div>

          <div className="hero-stack" aria-label="곧 끝나는 행사">
            {loading && <div className="skeleton hero-skel" />}
            {error && <p className="muted">{error}</p>}
            {!loading && !error && featured.length === 0 && <p className="muted">현재 진행중인 행사 정보를 준비 중입니다.</p>}
            {featured.map((ev, i) => {
              const left = daysUntil(ev.end_date)
              return (
                <Link key={ev.id} to={`/events/${ev.id}`} className={`card stack-card stack-${i}`}>
                  <div className="stack-poster">
                    <Poster src={ev.image_url} title={ev.title} category={ev.category} />
                  </div>
                  <div className="stack-body">
                    <p className="event-meta">
                      {ev.category} · {ev.district}
                    </p>
                    <h3 className="event-title">{ev.title}</h3>
                    <p className="event-date">{formatPeriod(ev.start_date, ev.end_date)}</p>
                    <span className="chip chip-ongoing">{left === 0 ? '오늘 종료' : `D-${left}`}</span>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      <section className="container steps">
        <h2>이렇게 사용해요</h2>
        <ol className="step-grid">
          {STEPS.map((s) => (
            <li key={s.n} className="card step">
              <span className="step-n">{s.n}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
