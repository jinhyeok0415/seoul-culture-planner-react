import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

// 내 찜 목록 + 해제. RLS 덕분에 본인 행만 내려온다.
export function useFavorites() {
  const [state, setState] = useState({ favorites: [], loading: true, error: '' })

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: '' }))
    const { data, error } = await supabase
      .from('favorites')
      .select('*, events(*)')
      .order('created_at', { ascending: false })
    if (error) setState({ favorites: [], loading: false, error: '찜 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.' })
    else setState({ favorites: data, loading: false, error: '' })
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const removeFavorite = useCallback(async (id) => {
    const { error } = await supabase.from('favorites').delete().eq('id', id)
    if (error) throw new Error('찜을 해제하지 못했습니다. 잠시 후 다시 시도해 주세요.')
    setState((s) => ({ ...s, favorites: s.favorites.filter((f) => f.id !== id) }))
  }, [])

  return { ...state, reload: load, removeFavorite }
}

// 한 행사에 대한 내 찜 1건(없으면 null) + 토글
export function useEventFavorite(eventId, enabled) {
  const [state, setState] = useState({ favorite: null, loading: enabled, error: '' })

  useEffect(() => {
    if (!enabled) {
      setState({ favorite: null, loading: false, error: '' })
      return undefined
    }
    let cancelled = false
    setState((s) => ({ ...s, loading: true, error: '' }))
    supabase
      .from('favorites')
      .select('*')
      .eq('event_id', eventId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) setState({ favorite: null, loading: false, error: '찜 정보를 확인하지 못했습니다.' })
        else setState({ favorite: data, loading: false, error: '' })
      })
    return () => {
      cancelled = true
    }
  }, [eventId, enabled])

  const toggle = useCallback(async () => {
    if (state.favorite) {
      const { error } = await supabase.from('favorites').delete().eq('id', state.favorite.id)
      if (error) throw new Error('찜을 해제하지 못했습니다. 잠시 후 다시 시도해 주세요.')
      setState({ favorite: null, loading: false, error: '' })
      return
    }
    const { data, error } = await supabase.from('favorites').insert({ event_id: Number(eventId) }).select('*').single()
    if (error) {
      if (error.code === '23505') throw new Error('이미 찜한 행사입니다.')
      throw new Error('찜하지 못했습니다. 잠시 후 다시 시도해 주세요.')
    }
    setState({ favorite: data, loading: false, error: '' })
  }, [eventId, state.favorite])

  return { ...state, toggle }
}
