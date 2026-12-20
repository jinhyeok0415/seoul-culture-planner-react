import { useState } from 'react'

// 포스터 이미지. 주소가 없거나 불러오기에 실패하면 분류 이름이 든 대체 이미지를 보여준다.
export default function Poster({ src, title, category }) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <div className="poster poster-fallback" role="img" aria-label={`${title} 포스터 없음`}>
        <span>{category || '문화행사'}</span>
      </div>
    )
  }
  return <img className="poster" src={src} alt={`${title} 포스터`} loading="lazy" onError={() => setFailed(true)} />
}
