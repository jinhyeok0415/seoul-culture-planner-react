import { useEffect, useMemo, useState } from 'react'
import { applyEventFilters } from '../lib/events'
import { kstToday } from '../lib/format'
import { supabase } from '../lib/supabase'

// 필터 조건에 맞는 행사 한 페이지 + 전체 건수를 DB에서 조회한다.
export function useEvents(filters, reloadKey = 0) {
  const [state, setState] = useState({ events: [], count: 0, loading: true, error: '' })
  const { q, category, district, free, period, sort, page } = filters

  useEffect(() => {
    let cancelled = false
    setState((s) => ({ ...s, loading: true, error: '' }))

    const query = supabase.from('events').select('*', { count: 'exact' })
    applyEventFilters(query, { q, category, district, free, period, sort, page }, kstToday()).then(
      ({ data, count, error }) => {
        if (cancelled) return
        if (error) setState({ events: [], count: 0, loading: false, error: '행사 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.' })
        else setState({ events: data, count: count ?? 0, loading: false, error: '' })
      },
    )
    return () => {
      cancelled = true
    }
  }, [q, category, district, free, period, sort, page, reloadKey])

  return state
}

let facetCache = null

// 필터 선택지(분류·자치구)를 DB의 실제 값에서 뽑는다.
export function useEventFacets(reloadKey = 0) {
  const [rows, setRows] = useState(facetCache ?? [])

  useEffect(() => {
    let cancelled = false
    supabase
      .from('events')
      .select('category, district')
      .limit(5000)
      .then(({ data, error }) => {
        if (cancelled || error || !data) return
        facetCache = data
        setRows(data)
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  return useMemo(() => {
    const uniq = (key) => [...new Set(rows.map((r) => r[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ko'))
    return { categories: uniq('category'), districts: uniq('district') }
  }, [rows])
}

export function useEvent(id) {
  const [state, setState] = useState({ event: null, loading: true, error: '' })

  useEffect(() => {
    let cancelled = false
    setState({ event: null, loading: true, error: '' })
    supabase
      .from('events')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) setState({ event: null, loading: false, error: '행사 정보를 불러오지 못했습니다.' })
        else setState({ event: data, loading: false, error: '' })
      })
    return () => {
      cancelled = true
    }
  }, [id])

  return state
}
