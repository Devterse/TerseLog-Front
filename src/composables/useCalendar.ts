import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { scheduleApi } from '@/api/schedule'
import { useRequest } from '@/composables/useRequest'
import { addDays, addMonths, koreaNow, monthDays, monthOf } from '@/utils/calendar'

const UPCOMING_DAYS = 60
const UPCOMING_COUNT = 5
const TODAY_CHECK_MS = 60_000

// 일정 화면의 상태. 보고 있는 달과 오늘부터 60일을 따로 읽는다(다른 달을 봐도 오늘과 다가오는 일정은 그대로 보인다)
export function useCalendar(initialDate?: string) {
  const today = ref(koreaNow().date)
  const selectedDate = ref(initialDate ?? today.value)
  const month = ref(monthOf(selectedDate.value))

  const monthly = useRequest(
    async (target: string) => {
      const days = monthDays(target)
      return (await scheduleApi.getBetween(days[0], days[days.length - 1])).data
    },
    { fallbackError: '일정을 불러오지 못했습니다.' },
  )
  const ahead = useRequest(
    async () => (await scheduleApi.getBetween(today.value, addDays(today.value, UPCOMING_DAYS))).data,
    { fallbackError: '다가오는 일정을 불러오지 못했습니다.', keepDataOnError: true },
  )

  const counts = computed(() => {
    const map = new Map<string, number>()
    for (const { date } of monthly.data.value ?? []) map.set(date, (map.get(date) ?? 0) + 1)
    return map
  })
  const daySchedules = computed(() => {
    const source = selectedDate.value === today.value ? ahead.data.value : monthly.data.value
    return (source ?? []).filter((s) => s.date === selectedDate.value)
  })
  // 반복 일정은 가장 가까운 하루만 보여 준다
  const upcoming = computed(() => {
    const seen = new Set<number>()
    return (ahead.data.value ?? [])
      .filter((s) => s.date > today.value && !seen.has(s.id) && seen.add(s.id))
      .slice(0, UPCOMING_COUNT)
  })

  function moveMonth(step: number) {
    month.value = addMonths(month.value, step)
    selectedDate.value = today.value
  }

  function showDate(date: string) {
    selectedDate.value = date
    month.value = monthOf(date)
  }

  function reload() {
    return Promise.all([monthly.execute(month.value), ahead.execute()])
  }

  watch(month, (target) => void monthly.execute(target), { immediate: true })
  watch(today, () => void ahead.execute(), { immediate: true })

  // 화면을 켜 둔 채 자정이 지나면 오늘을 바꾼다
  const timer = window.setInterval(() => {
    const now = koreaNow().date
    if (now === today.value) return
    if (selectedDate.value === today.value) selectedDate.value = now
    today.value = now
  }, TODAY_CHECK_MS)
  onBeforeUnmount(() => window.clearInterval(timer))

  return { today, month, selectedDate, monthly, ahead, counts, daySchedules, upcoming, moveMonth, showDate, reload }
}
