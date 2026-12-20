import { useEffect, useState } from 'react'
import { kstToday } from '../lib/format'
import { supabase } from '../lib/supabase'

// 메인 화면용 실데이터: 전체/무료/진행중 건수 + 곧 끝나는 행사 3건
export function useHomeData() {
  const [state, setState] = useState({ stats: null, featured: [], loading: true, error: '' })

  useEffect(() => {
    let cancelled = false
    const today = kstToday()
    const count = (q) => q.then(({ count: c, error }) => {
      if (error) throw error
      return c ?? 0
    })

    Promise.all([
      count(supabase.from('events').select('id', { count: 'exact', head: true }).gte('end_date', today)),
      count(supabase.from('events').select('id', { count: 'exact', head: true }).gte('end_date', today).eq('is_free', true)),
      count(supabase.from('events').select('id', { count: 'exact', head: true }).lte('start_date', today).gte('end_date', today)),
      supabase
        .from('events')
        .select('id, title, category, district, start_date, end_date, image_url, is_free')
        .gte('end_date', today)
        .lte('start_date', today)
        .not('image_url', 'is', null)
        .order('end_date', { ascending: true })
        .limit(3)
        .then(({ data, error }) => {
          if (error) throw error
          return data
        }),
    ])
      .then(([current, free, ongoing, featured]) => {
        if (!cancelled) setState({ stats: { current, free, ongoing }, featured, loading: false, error: '' })
      })
      .catch(() => {
        if (!cancelled) setState({ stats: null, featured: [], loading: false, error: '행사 정보를 불러오지 못했습니다.' })
      })

    return () => {
      cancelled = true
    }
  }, [])

  return state
}
