import { useState } from 'react'

// 찜 토글 버튼. favorite 가 있으면 찜한 상태.
export default function FavoriteButton({ favorite, onToggle }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const handleClick = async () => {
    setBusy(true)
    setError('')
    try {
      await onToggle()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fav-box">
      <button
        type="button"
        className={`btn ${favorite ? 'btn-primary' : 'btn-outline'}`}
        aria-pressed={Boolean(favorite)}
        disabled={busy}
        onClick={handleClick}
      >
        {favorite ? '♥ 찜한 행사' : '♡ 찜하기'}
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
