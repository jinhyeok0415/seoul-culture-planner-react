import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Loading } from './StateMessage'
import ReviewForm from './ReviewForm'
import StarRating from './StarRating'

// 행사 상세의 "내 후기" 카드: 작성 / 보기 / 수정 / 삭제
export default function ReviewBox({ user, review, loading, error, onSave, onDelete, fromPath }) {
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleDelete = async () => {
    setBusy(true)
    setActionError('')
    try {
      await onDelete()
      setConfirming(false)
    } catch (e) {
      setActionError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card plan-box">
      <h2>내 후기</h2>
      {!user && (
        <>
          <p className="muted">로그인하면 별점과 한줄평을 남길 수 있습니다.</p>
          <Link to="/login" state={{ from: fromPath }} className="btn btn-outline">
            로그인하고 후기 남기기
          </Link>
        </>
      )}
      {user && loading && <Loading label="내 후기를 확인하는 중…" />}
      {user && !loading && error && <p className="form-error" role="alert">{error}</p>}

      {user && !loading && !error && !review && !editing && (
        <button type="button" className="btn btn-outline" onClick={() => setEditing(true)}>
          후기 남기기
        </button>
      )}

      {user && !loading && !error && editing && (
        <ReviewForm
          initial={review}
          submitLabel={review ? '후기 수정' : '후기 등록'}
          onSubmit={async (values) => {
            await onSave(values)
            setEditing(false)
          }}
          onCancel={() => setEditing(false)}
        />
      )}

      {user && !loading && !error && review && !editing && (
        <>
          <StarRating value={review.rating} />
          {review.comment && <p className="plan-memo">{review.comment}</p>}
          {actionError && <p className="form-error" role="alert">{actionError}</p>}
          {confirming ? (
            <div className="confirm" role="alertdialog" aria-label="후기 삭제 확인">
              <p>이 후기를 삭제할까요? 되돌릴 수 없습니다.</p>
              <div className="form-actions">
                <button type="button" className="btn btn-danger" disabled={busy} onClick={handleDelete}>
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
  )
}
