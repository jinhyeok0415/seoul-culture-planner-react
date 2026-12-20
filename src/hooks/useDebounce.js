import { useEffect, useState } from 'react'

// 값이 바뀐 뒤 delay(ms) 동안 추가 변경이 없을 때만 반영한다. (검색어 입력마다 DB를 호출하지 않기 위함)
export function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return debounced
}
