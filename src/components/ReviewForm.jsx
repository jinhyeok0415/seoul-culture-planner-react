import { useState } from 'react'
import { REVIEW_MAX, validateRating, validateReviewComment } from '../lib/validators'
import StarRating from './StarRating'

// 후기 작성/수정 공용 폼 (별점 1~5 필수 + 한줄평 선택)
export default function ReviewForm({ initial, submitLabel, onSubmit, onCancel }) {
  const [rating, setRating] = useState(initial?.rating ?? 0)
  const [comment, setComment] = useState(initial?.comment ?? '')
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = { rating: validateRating(rating), comment: validateReviewComment(comment) }
    setErrors(next)
    setSubmitError('')
    if (next.rating || next.comment) return

    setSaving(true)
    try {
      await onSubmit({ rating, comment: comment.trim() })
    } catch (err) {
      setSubmitError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="plan-form" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <span>별점</span>
        <StarRating value={rating} onChange={setRating} />
        {errors.rating && <small className="field-error">{errors.rating}</small>}
      </div>
      <label className="field">
        <span>한줄평 (선택)</span>
        <textarea
          className="input"
          rows={3}
          value={comment}
          placeholder="다녀온 느낌을 짧게 남겨 보세요."
          onChange={(e) => setComment(e.target.value)}
          aria-invalid={Boolean(errors.comment)}
        />
        <small className={errors.comment ? 'field-error' : 'field-hint'}>
          {errors.comment || `${comment.length} / ${REVIEW_MAX}자`}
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
