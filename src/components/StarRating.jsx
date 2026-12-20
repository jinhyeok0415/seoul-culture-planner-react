// 별점. onChange 가 없으면 읽기 전용(표시만)으로 동작한다.
export default function StarRating({ value = 0, onChange, label = '별점' }) {
  const stars = [1, 2, 3, 4, 5]

  if (!onChange) {
    return (
      <span className="stars" role="img" aria-label={`${label} 5점 만점에 ${value}점`}>
        {stars.map((n) => (
          <span key={n} className={n <= value ? 'star on' : 'star'} aria-hidden="true">
            ★
          </span>
        ))}
      </span>
    )
  }

  return (
    <div className="stars stars-input" role="radiogroup" aria-label={label}>
      {stars.map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={n === value}
          aria-label={`${n}점`}
          className={n <= value ? 'star on' : 'star'}
          onClick={() => onChange(n)}
        >
          ★
        </button>
      ))}
    </div>
  )
}
