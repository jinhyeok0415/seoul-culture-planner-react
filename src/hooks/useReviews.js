import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const SAVE_ERROR = '후기를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.'
const DELETE_ERROR = '후기를 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.'

// 내 후기 목록 + 수정/삭제. RLS 덕분에 본인 행만 내려온다.
export function useReviews() {
  const [state, setState] = useState({ reviews: [], loading: true, error: '' })

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: '' }))
    const { data, error } = await supabase
      .from('reviews')
      .select('*, events(*)')
      .order('updated_at', { ascending: false })
    if (error) setState({ reviews: [], loading: false, error: '내 후기를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.' })
    else setState({ reviews: data, loading: false, error: '' })
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const updateReview = useCallback(async (id, patch) => {
    const { data, error } = await supabase.from('reviews').update(patch).eq('id', id).select('*, events(*)').single()
    if (error) throw new Error(SAVE_ERROR)
    setState((s) => ({ ...s, reviews: s.reviews.map((r) => (r.id === id ? data : r)) }))
    return data
  }, [])

  const removeReview = useCallback(async (id) => {
    const { error } = await supabase.from('reviews').delete().eq('id', id)
    if (error) throw new Error(DELETE_ERROR)
    setState((s) => ({ ...s, reviews: s.reviews.filter((r) => r.id !== id) }))
  }, [])

  return { ...state, reload: load, updateReview, removeReview }
}

// 한 행사에 대한 내 후기 1건(없으면 null) + 작성/수정/삭제
export function useEventReview(eventId, enabled) {
  const [state, setState] = useState({ review: null, loading: enabled, error: '' })

  useEffect(() => {
    if (!enabled) {
      setState({ review: null, loading: false, error: '' })
      return undefined
    }
    let cancelled = false
    setState((s) => ({ ...s, loading: true, error: '' }))
    supabase
      .from('reviews')
      .select('*')
      .eq('event_id', eventId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) setState({ review: null, loading: false, error: '내 후기를 확인하지 못했습니다.' })
        else setState({ review: data, loading: false, error: '' })
      })
    return () => {
      cancelled = true
    }
  }, [eventId, enabled])

  const saveReview = useCallback(
    async ({ rating, comment }) => {
      if (state.review) {
        const { data, error } = await supabase
          .from('reviews')
          .update({ rating, comment })
          .eq('id', state.review.id)
          .select('*')
          .single()
        if (error) throw new Error(SAVE_ERROR)
        setState({ review: data, loading: false, error: '' })
        return data
      }
      const { data, error } = await supabase
        .from('reviews')
        .insert({ event_id: Number(eventId), rating, comment })
        .select('*')
        .single()
      if (error) {
        if (error.code === '23505') throw new Error('이미 후기를 남긴 행사입니다. 새로고침 후 수정해 주세요.')
        throw new Error(SAVE_ERROR)
      }
      setState({ review: data, loading: false, error: '' })
      return data
    },
    [eventId, state.review],
  )

  const deleteReview = useCallback(async () => {
    if (!state.review) return
    const { error } = await supabase.from('reviews').delete().eq('id', state.review.id)
    if (error) throw new Error(DELETE_ERROR)
    setState({ review: null, loading: false, error: '' })
  }, [state.review])

  return { ...state, saveReview, deleteReview }
}
