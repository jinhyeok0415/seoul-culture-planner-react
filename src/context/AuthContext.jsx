import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { translateAuthError } from '../lib/validators'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  // 앱 시작 시 저장된 세션을 복원하고, 로그인/로그아웃 변화를 구독한다.
  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  const signUp = useCallback(async ({ email, password, nickname }) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { nickname: nickname.trim() } },
    })
    if (error) throw new Error(translateAuthError(error.message))
    // 이미 가입된 이메일은 오류 대신 identities 가 빈 배열로 올 수 있다.
    if (data.user && data.user.identities?.length === 0) throw new Error(translateAuthError('already registered'))
    return data
  }, [])

  const signIn = useCallback(async ({ email, password }) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) throw new Error(translateAuthError(error.message))
    return data
  }, [])

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw new Error('로그아웃하지 못했습니다. 다시 시도해 주세요.')
  }, [])

  const user = session?.user ?? null
  const value = useMemo(
    () => ({
      user,
      nickname: user?.user_metadata?.nickname || user?.email?.split('@')[0] || '',
      loading,
      signUp,
      signIn,
      signOut,
    }),
    [user, loading, signUp, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth 는 AuthProvider 안에서만 사용할 수 있습니다.')
  return ctx
}
