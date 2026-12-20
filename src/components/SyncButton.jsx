import { useState } from 'react'
import { supabase } from '../lib/supabase'

// Edge Function(sync-events)을 호출해 서울 API 최신 데이터를 DB 로 수집한다. 로그인한 사용자만 사용.
export default function SyncButton({ onDone }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)

  const run = async () => {
    setBusy(true)
    setMessage('')
    setIsError(false)
    try {
      const { data, error } = await supabase.functions.invoke('sync-events', { body: {} })
      if (error) throw error
      if (data?.error) throw new Error(data.error)
      setMessage(
        data.skipped
          ? '최근 6시간 이내에 이미 수집했습니다. 현재 데이터가 최신입니다.'
          : `서울시 데이터 ${data.fetched.toLocaleString()}건을 확인해 행사 ${data.saved.toLocaleString()}건을 저장했습니다.`,
      )
      onDone?.()
    } catch {
      setIsError(true)
      setMessage('최신 데이터를 가져오지 못했습니다. 잠시 후 다시 시도해 주세요.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="sync">
      <button type="button" className="btn btn-outline" onClick={run} disabled={busy}>
        {busy ? '서울시에서 가져오는 중…' : '최신 행사 데이터 가져오기'}
      </button>
      {message && (
        <p className={isError ? 'form-error' : 'field-hint'} role={isError ? 'alert' : 'status'}>
          {message}
        </p>
      )}
    </div>
  )
}
