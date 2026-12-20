// 입력값 검증: 오류가 있으면 안내 메시지(문자열)를, 없으면 빈 문자열('')을 반환한다.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateEmail(value = '') {
  const v = value.trim()
  if (!v) return '이메일을 입력해 주세요.'
  if (!EMAIL_RE.test(v)) return '올바른 이메일 형식이 아닙니다. (예: name@example.com)'
  return ''
}

export function validatePassword(value = '') {
  if (!value) return '비밀번호를 입력해 주세요.'
  if (value.length < 8) return '비밀번호는 8자 이상이어야 합니다.'
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return '비밀번호는 영문과 숫자를 모두 포함해야 합니다.'
  return ''
}

export function validatePasswordConfirm(password = '', confirm = '') {
  if (!confirm) return '비밀번호 확인을 입력해 주세요.'
  if (password !== confirm) return '비밀번호가 일치하지 않습니다.'
  return ''
}

export function validateNickname(value = '') {
  const v = value.trim()
  if (!v) return '닉네임을 입력해 주세요.'
  if (v.length > 20) return '닉네임은 20자 이하로 입력해 주세요.'
  return ''
}

export const MEMO_MAX = 500

export function validateMemo(value = '') {
  if (value.length > MEMO_MAX) return `메모는 ${MEMO_MAX}자 이하로 입력해 주세요. (현재 ${value.length}자)`
  return ''
}

export const REVIEW_MAX = 300

// 후기 별점은 1~5 사이 정수여야 한다.
export function validateRating(value) {
  const n = Number(value)
  if (!value || !Number.isInteger(n) || n < 1 || n > 5) return '별점을 1~5점 중에서 선택해 주세요.'
  return ''
}

export function validateReviewComment(value = '') {
  if (value.length > REVIEW_MAX) return `한줄평은 ${REVIEW_MAX}자 이하로 입력해 주세요. (현재 ${value.length}자)`
  return ''
}

// 방문 예정일은 비워 둘 수 있지만, 입력했다면 행사 기간 안이어야 한다. (YYYY-MM-DD 문자열 비교)
export function validateVisitDate(value = '', event = null) {
  if (!value) return ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return '날짜 형식이 올바르지 않습니다.'
  if (event && (value < event.start_date || value > event.end_date)) {
    return `방문일은 행사 기간(${event.start_date} ~ ${event.end_date}) 안이어야 합니다.`
  }
  return ''
}

// Supabase Auth 영문 오류를 사용자 안내 문구로 바꾼다.
export function translateAuthError(message = '') {
  const m = message.toLowerCase()
  if (m.includes('invalid login credentials')) return '이메일 또는 비밀번호가 올바르지 않습니다.'
  if (m.includes('already registered') || m.includes('already been registered')) return '이미 가입된 이메일입니다. 로그인해 주세요.'
  if (m.includes('email not confirmed')) return '이메일 인증이 완료되지 않았습니다. 메일함을 확인해 주세요.'
  if (m.includes('rate limit') || m.includes('too many')) return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.'
  if (m.includes('failed to fetch') || m.includes('network')) return '네트워크 연결을 확인해 주세요.'
  if (m.includes('password')) return '비밀번호 조건을 확인해 주세요.'
  return '요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.'
}
