import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PlanForm from '../components/PlanForm'
import Poster from '../components/Poster'
import { EmptyState, ErrorMessage, Loading } from '../components/StateMessage'
import { usePlans } from '../hooks/usePlans'
import { PLAN_STATUS, formatPeriod } from '../lib/format'

const TABS = [
  { value: 'ALL', label: '전체' },
  { value: 'PLANNED', label: '예정' },
  { value: 'DONE', label: '다녀옴' },
]

function PlanItem({ plan, onUpdate, onRemove }) {
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)
  const ev = plan.events
  const status = PLAN_STATUS[plan.status]

  const run = async (fn) => {
    setBusy(true)
    setActionError('')
    try {
      await fn()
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
          <span className={`chip chip-plan-${plan.status.toLowerCase()}`}>{status.label}</span>
          <span className="event-meta">
            {ev.category} · {ev.district}
          </span>
        </div>
        <h3 className="event-title">
          <Link to={`/events/${ev.id}`}>{ev.title}</Link>
        </h3>
        <p className="event-date">행사 기간 {formatPeriod(ev.start_date, ev.end_date)}</p>
        <p>
          <strong>방문 예정일</strong> {plan.visit_date ? plan.visit_date.replaceAll('-', '.') : '정하지 않음'}
        </p>
        {plan.memo && <p className="plan-memo">{plan.memo}</p>}

        {actionError && <p className="form-error" role="alert">{actionError}</p>}

        {editing ? (
          <PlanForm
            event={ev}
            initial={plan}
            submitLabel="수정 저장"
            onSubmit={async (values) => {
              await onUpdate(plan.id, values)
              setEditing(false)
            }}
            onCancel={() => setEditing(false)}
          />
        ) : confirming ? (
          <div className="confirm" role="alertdialog" aria-label="삭제 확인">
            <p>이 일정을 삭제할까요? 되돌릴 수 없습니다.</p>
            <div className="form-actions">
              <button type="button" className="btn btn-danger" disabled={busy} onClick={() => run(() => onRemove(plan.id))}>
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
            <button
              type="button"
              className="btn btn-outline"
              disabled={busy}
              onClick={() => run(async () => { await onUpdate(plan.id, { status: status.next }); setBusy(false) })}
            >
              {status.nextLabel}
            </button>
            <button type="button" className="btn btn-ghost danger" onClick={() => setConfirming(true)}>
              삭제
            </button>
          </div>
        )}
      </div>
    </li>
  )
}

export default function MyPlansPage() {
  const { plans, loading, error, reload, updatePlan, removePlan } = usePlans()
  const [tab, setTab] = useState('ALL')

  const counts = useMemo(
    () => ({
      ALL: plans.length,
      PLANNED: plans.filter((p) => p.status === 'PLANNED').length,
      DONE: plans.filter((p) => p.status === 'DONE').length,
    }),
    [plans],
  )
  const visible = useMemo(() => (tab === 'ALL' ? plans : plans.filter((p) => p.status === tab)), [plans, tab])

  return (
    <section className="container page">
      <header className="page-head">
        <h1>내 일정</h1>
        <p className="muted">담아 둔 행사의 방문일과 메모를 관리하세요.</p>
      </header>

      <div className="tabs" role="tablist" aria-label="일정 상태">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={tab === t.value}
            className={`tab ${tab === t.value ? 'active' : ''}`}
            onClick={() => setTab(t.value)}
          >
            {t.label} <span className="tab-count">{counts[t.value]}</span>
          </button>
        ))}
      </div>

      {loading && <Loading label="내 일정을 불러오는 중…" />}
      {!loading && error && <ErrorMessage message={error} onRetry={reload} />}
      {!loading && !error && plans.length === 0 && (
        <EmptyState title="아직 담아 둔 일정이 없어요" message="마음에 드는 행사를 찾아 내 일정에 담아 보세요.">
          <Link to="/events" className="btn btn-primary">
            행사 찾으러 가기
          </Link>
        </EmptyState>
      )}
      {!loading && !error && plans.length > 0 && visible.length === 0 && (
        <EmptyState title={`'${TABS.find((t) => t.value === tab).label}' 상태의 일정이 없습니다`} />
      )}
      {!loading && !error && visible.length > 0 && (
        <ul className="plan-list">
          {visible.map((p) => (
            <PlanItem key={p.id} plan={p} onUpdate={updatePlan} onRemove={removePlan} />
          ))}
        </ul>
      )}
    </section>
  )
}
