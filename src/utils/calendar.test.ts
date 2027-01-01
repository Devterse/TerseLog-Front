import { afterEach, describe, expect, it, vi } from 'vitest'
import { addDays, addMonths, formatDay, isDate, koreaNow, monthDays, weekdayOf } from '@/utils/calendar'

afterEach(() => vi.useRealTimers())

describe('일정 날짜 계산', () => {
  it('브라우저 시간대와 관계없이 한국의 오늘을 준다', () => {
    vi.useFakeTimers({ now: new Date('2027-01-13T15:30:00Z') })

    expect(koreaNow()).toEqual({ date: '2027-01-14', hour: 0 })
  })

  it('달과 해를 넘겨 더하고 뺀다', () => {
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01')
    expect(addMonths('2027-01', -1)).toBe('2026-12')
    expect(addMonths('2027-12', 1)).toBe('2028-01')
  })

  it('윤년 2월은 29일까지다', () => {
    expect(monthDays('2028-02').at(-1)).toBe('2028-02-29')
    expect(monthDays('2027-02')).toHaveLength(28)
  })

  it('요일과 날짜 표시', () => {
    expect(weekdayOf('2027-01-14')).toBe('목')
    expect(formatDay('2027-01-08', '2027-01-14')).toBe('1월 8일')
    expect(formatDay('2026-12-31', '2027-01-14')).toBe('2026년 12월 31일')
  })

  it.each(['2027-13-01', '2027-1-1', 'x', undefined, ['2027-01-01']])('날짜가 아닌 값을 거른다: %s', (value) => {
    expect(isDate(value)).toBe(false)
  })
})
