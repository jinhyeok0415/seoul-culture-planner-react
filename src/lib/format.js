// 날짜 문자열은 모두 'YYYY-MM-DD' (KST 기준)로 다룬다.

export function kstToday(now = new Date()) {
  return new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

const dot = (d) => d.replaceAll('-', '.')

export function formatPeriod(start, end) {
  if (!start) return ''
  return start === end || !end ? dot(start) : `${dot(start)} ~ ${dot(end)}`
}

export function getEventStatus(start, end, today = kstToday()) {
  if (end < today) return { key: 'ended', label: '종료' }
  if (start > today) return { key: 'upcoming', label: '예정' }
  return { key: 'ongoing', label: '진행중' }
}

// 종료까지 남은 일수 (오늘 종료면 0, 이미 끝났으면 음수)
export function daysUntil(date, today = kstToday()) {
  const ms = new Date(`${date}T00:00:00Z`) - new Date(`${today}T00:00:00Z`)
  return Math.round(ms / 86400000)
}

export const PLAN_STATUS = {
  PLANNED: { label: '예정', next: 'DONE', nextLabel: '다녀옴으로 표시' },
  DONE: { label: '다녀옴', next: 'PLANNED', nextLabel: '예정으로 되돌리기' },
}
