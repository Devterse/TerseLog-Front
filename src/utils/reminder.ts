import type { ReminderLead } from '@/types/api'

interface ReminderOption {
  value: ReminderLead
  label: string
}

const TIMED: ReminderOption[] = [
  { value: 'TEN_MINUTES', label: '10분 전' },
  { value: 'ONE_HOUR', label: '1시간 전' },
  { value: 'ONE_DAY', label: '하루 전' },
]
const ALL_DAY: ReminderOption[] = [
  { value: 'DAY_OF', label: '당일 오전 9시' },
  { value: 'ONE_DAY', label: '하루 전 오전 9시' },
]

export const reminderOptions = (allDay: boolean) => (allDay ? ALL_DAY : TIMED)

// '10분 전, 1시간 전 알림'. 알림이 없으면 빈 문자열
export function reminderSummary(reminders: ReminderLead[], allDay: boolean): string {
  const labels = reminderOptions(allDay).filter((o) => reminders.includes(o.value)).map((o) => o.label)
  return labels.length > 0 ? `${labels.join(', ')} 알림` : ''
}

export const LEAD_MESSAGE: Record<ReminderLead, string> = {
  DAY_OF: '오늘 일정이에요',
  TEN_MINUTES: '10분 뒤에 시작해요',
  ONE_HOUR: '1시간 뒤에 시작해요',
  ONE_DAY: '하루 전이에요',
}
