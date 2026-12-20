import { useState } from 'react'
import { MEMO_MAX, validateMemo, validateVisitDate } from '../lib/validators'

// 일정 등록/수정 공용 폼. event 는 행사 기간 검증에 쓴다.
export default function PlanForm({ event, initial, submitLabel, onSubmit, onCancel }) {
  const [visitDate, setVisitDate] = useState(initial?.visit_date ?? '')
  const [memo, setMemo] = useState(initial?.memo ?? '')
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = { visitDate: validateVisitDate(visitDate, event), memo: validateMemo(memo) }
    setErrors(next)
    setSubmitError('')
    if (next.visitDate || next.memo) return

    setSaving(true)
    try {
      await onSubmit({ visit_date: visitDate || null, memo: memo.trim() })
    } catch (err) {
      setSubmitError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="plan-form" onSubmit={handleSubmit} noValidate>
      <label className="field">
        <span>방문 예정일 (선택)</span>
        <input
          type="date"
          className="input"
          value={visitDate}
          min={event?.start_date}
          max={event?.end_date}
          onChange={(e) => setVisitDate(e.target.value)}
          aria-invalid={Boolean(errors.visitDate)}
        />
        {errors.visitDate && <small className="field-error">{errors.visitDate}</small>}
      </label>
      <label className="field">
        <span>메모 (선택)</span>
        <textarea
          className="input"
          rows={3}
          value={memo}
          placeholder="같이 갈 사람, 예약 여부, 준비물 등을 적어 두세요."
          onChange={(e) => setMemo(e.target.value)}
          aria-invalid={Boolean(errors.memo)}
        />
        <small className={errors.memo ? 'field-error' : 'field-hint'}>
          {errors.memo || `${memo.length} / ${MEMO_MAX}자`}
        </small>
      </label>
      {submitError && (
        <p className="form-error" role="alert">
          {submitError}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? '저장 중…' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-outline" onClick={onCancel} disabled={saving}>
            취소
          </button>
        )}
      </div>
    </form>
  )
}
