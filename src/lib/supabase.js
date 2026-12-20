import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// .env 가 없어도 앱이 즉시 죽지 않도록 자리표시 값으로 생성하고, isConfigured 로 화면에서 안내한다.
export const isConfigured = Boolean(url && anonKey)
export const supabase = createClient(url ?? 'http://localhost:54321', anonKey ?? 'missing-anon-key')
