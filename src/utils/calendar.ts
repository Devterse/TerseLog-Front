// 일정의 날짜 계산. 날짜는 'YYYY-MM-DD', 달은 'YYYY-MM' 문자열로 다룬다(글자 비교가 곧 날짜 비교다).
// 일정은 한국 시간이라 브라우저 시간대를 쓰지 않는다. 계산만 UTC로 해서 시간대 때문에 하루가 밀리지 않게 한다
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const
const DAY_MS = 86_400_000

export function koreaNow(): { date: string; hour: number } {
  const [date, time] = new Date(Date.now() + 9 * 3_600_000).toISOString().split('T')
  return { date, hour: Number(time.slice(0, 2)) }
}

const toUtc = (date: string) => new Date(`${date}T00:00:00Z`)
const toIso = (utc: Date) => utc.toISOString().slice(0, 10)

export function isDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(toUtc(value).getTime())
}

export function addDays(date: string, days: number): string {
  return toIso(new Date(toUtc(date).getTime() + days * DAY_MS))
}

export const monthOf = (date: string) => date.slice(0, 7)
export const dayOf = (date: string) => Number(date.slice(8))
export const weekdayOf = (date: string) => WEEKDAYS[toUtc(date).getUTCDay()]

export function addMonths(month: string, months: number): string {
  const first = toUtc(`${month}-01`)
  first.setUTCMonth(first.getUTCMonth() + months)
  return monthOf(toIso(first))
}

export function monthDays(month: string): string[] {
  const next = toUtc(`${addMonths(month, 1)}-01`).getTime()
  const first = `${month}-01`
  return Array.from({ length: (next - toUtc(first).getTime()) / DAY_MS }, (_, i) => addDays(first, i))
}

// '1월 8일'. 올해가 아니면 연도를 붙인다
export function formatDay(date: string, today: string): string {
  const day = `${Number(date.slice(5, 7))}월 ${dayOf(date)}일`
  return date.slice(0, 4) === today.slice(0, 4) ? day : `${date.slice(0, 4)}년 ${day}`
}
