import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const SAVE_ERROR = '저장하지 못했습니다. 잠시 후 다시 시도해 주세요.'

// 내 일정 목록 조회 + 수정/삭제. RLS 덕분에 본인 행만 내려온다.
export function usePlans() {
  const [state, setState] = useState({ plans: [], loading: true, error: '' })

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: '' }))
    const { data, error } = await supabase
      .from('plans')
      .select('*, events(*)')
      .order('created_at', { ascending: false })
    if (error) setState({ plans: [], loading: false, error: '내 일정을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.' })
    else setState({ plans: data, loading: false, error: '' })
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const updatePlan = useCallback(async (id, patch) => {
    const { data, error } = await supabase.from('plans').update(patch).eq('id', id).select('*, events(*)').single()
    if (error) throw new Error(SAVE_ERROR)
    setState((s) => ({ ...s, plans: s.plans.map((p) => (p.id === id ? data : p)) }))
    return data
  }, [])

  const removePlan = useCallback(async (id) => {
    const { error } = await supabase.from('plans').delete().eq('id', id)
    if (error) throw new Error('삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.')
    setState((s) => ({ ...s, plans: s.plans.filter((p) => p.id !== id) }))
  }, [])

  return { ...state, reload: load, updatePlan, removePlan }
}

// 한 행사에 대한 내 일정 1건 (없으면 null) + 생성
export function useEventPlan(eventId, enabled) {
  const [state, setState] = useState({ plan: null, loading: enabled, error: '' })

  useEffect(() => {
    if (!enabled) {
      setState({ plan: null, loading: false, error: '' })
      return undefined
    }
    let cancelled = false
    setState((s) => ({ ...s, loading: true, error: '' }))
    supabase
      .from('plans')
      .select('*')
      .eq('event_id', eventId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) setState({ plan: null, loading: false, error: '내 일정 정보를 확인하지 못했습니다.' })
        else setState({ plan: data, loading: false, error: '' })
      })
    return () => {
      cancelled = true
    }
  }, [eventId, enabled])

  const createPlan = useCallback(
    async ({ visit_date, memo }) => {
      const { data, error } = await supabase
        .from('plans')
        .insert({ event_id: Number(eventId), visit_date: visit_date || null, memo })
        .select('*')
        .single()
      if (error) {
        if (error.code === '23505') throw new Error('이미 내 일정에 담긴 행사입니다.')
        throw new Error(SAVE_ERROR)
      }
      setState({ plan: data, loading: false, error: '' })
      return data
    },
    [eventId],
  )

  return { ...state, createPlan }
}
