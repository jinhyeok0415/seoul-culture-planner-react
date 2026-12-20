import { useMemo } from 'react'

// 현재 페이지 주변 최대 5개 번호만 보여준다.
export function pageWindow(page, totalPages, size = 5) {
  const start = Math.max(1, Math.min(page - Math.floor(size / 2), totalPages - size + 1))
  const end = Math.min(totalPages, start + size - 1)
  return Array.from({ length: end - start + 1 }, (_, i) => start + i)
}

export default function Pagination({ page, totalPages, onChange }) {
  const pages = useMemo(() => pageWindow(page, totalPages), [page, totalPages])
  if (totalPages <= 1) return null

  return (
    <nav className="pagination" aria-label="페이지 이동">
      <button type="button" className="btn btn-outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        이전
      </button>
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          className={`page-num ${p === page ? 'active' : ''}`}
          aria-current={p === page ? 'page' : undefined}
          onClick={() => onChange(p)}
        >
          {p}
        </button>
      ))}
      <button type="button" className="btn btn-outline" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        다음
      </button>
    </nav>
  )
}
