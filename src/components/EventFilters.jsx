import { useEffect, useRef, useState } from 'react'
import { useDebounce } from '../hooks/useDebounce'
import { PERIODS, SORTS } from '../lib/events'

// 검색·필터·정렬 폼. 값은 부모(URL 쿼리)가 가지고 있고, 검색어만 입력 중 상태를 따로 둔다.
export default function EventFilters({ filters, facets, onChange, onReset }) {
  const [text, setText] = useState(filters.q)
  const [open, setOpen] = useState(false) // 모바일에서 필터 패널 열림 여부
  const searchRef = useRef(null)
  const debounced = useDebounce(text, 400)

  // 입력이 멈추면 검색어를 URL 에 반영한다.
  useEffect(() => {
    if (debounced !== filters.q) onChange({ q: debounced })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced])

  // 뒤로 가기·초기화로 URL 의 q 가 바뀌면 입력창도 맞춘다.
  useEffect(() => {
    setText(filters.q)
  }, [filters.q])

  // "/" 키로 검색창에 바로 이동
  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'SELECT' && tag !== 'TEXTAREA') {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const handleSubmit = (e) => {
    e.preventDefault()
    onChange({ q: text.trim() })
  }

  return (
    <form className="card filters" onSubmit={handleSubmit} role="search" aria-label="행사 검색">
      <div className="search-row">
        <input
          ref={searchRef}
          type="search"
          className="input"
          placeholder="행사명 또는 장소 검색 ( / 키로 이동 )"
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="행사명 또는 장소 검색"
        />
        <button type="submit" className="btn btn-primary">
          검색
        </button>
        <button
          type="button"
          className="btn btn-outline filter-toggle"
          aria-expanded={open}
          aria-controls="filter-panel"
          onClick={() => setOpen((v) => !v)}
        >
          필터 {open ? '접기' : '펼치기'}
        </button>
      </div>

      <div id="filter-panel" className={`filter-panel ${open ? 'open' : ''}`}>
        <label className="field">
          <span>분류</span>
          <select className="input" value={filters.category} onChange={(e) => onChange({ category: e.target.value })}>
            <option value="">전체 분류</option>
            {facets.categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>자치구</span>
          <select className="input" value={filters.district} onChange={(e) => onChange({ district: e.target.value })}>
            <option value="">전체 자치구</option>
            {facets.districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>기간</span>
          <select className="input" value={filters.period} onChange={(e) => onChange({ period: e.target.value })}>
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>정렬</span>
          <select className="input" value={filters.sort} onChange={(e) => onChange({ sort: e.target.value })}>
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={filters.free} onChange={(e) => onChange({ free: e.target.checked })} />
          <span>무료만 보기</span>
        </label>
        <button type="button" className="btn btn-ghost" onClick={onReset}>
          조건 초기화
        </button>
      </div>
    </form>
  )
}
