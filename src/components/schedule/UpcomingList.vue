<script setup lang="ts">
import type { ScheduleResponse } from '@/types/api'
import { dayOf, formatDay, monthOf, weekdayOf } from '@/utils/calendar'

const props = defineProps<{ today: string; schedules: ScheduleResponse[] }>()
const emit = defineEmits<{ open: [schedule: ScheduleResponse] }>()

// 이번 달이 아니면 날짜 원만으로는 헷갈려 몇 월인지 함께 적는다
function when({ date, time }: ScheduleResponse) {
  const weekday = weekdayOf(date)
  const day = monthOf(date) === monthOf(props.today) ? weekday : `${formatDay(date, props.today)} ${weekday}`
  return `${day} · ${time ?? '종일'}`
}
</script>

<template>
  <div>
    <h2 class="text-[17px] font-bold text-fg">다가오는 일정</h2>
    <p v-if="schedules.length === 0" class="pt-3 pb-1 text-sm text-muted">다가오는 일정이 없어요.</p>
    <ul v-else class="mt-2 -mb-2">
      <li v-for="schedule in schedules" :key="schedule.id">
        <button
          type="button"
          class="-mx-3 flex min-h-14 w-[calc(100%+1.5rem)] cursor-pointer items-center gap-3.5 rounded-2xl px-3 py-2 text-left transition-colors outline-none hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-accent"
          @click="emit('open', schedule)"
        >
          <span
            class="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent/15 text-sm font-bold text-fg tabular-nums"
            aria-hidden="true"
            >{{ dayOf(schedule.date) }}</span
          >
          <span class="min-w-0 flex-1 font-semibold wrap-anywhere text-fg">{{ schedule.title }}</span>
          <span class="shrink-0 text-[13px] text-muted">{{ when(schedule) }}</span>
        </button>
      </li>
    </ul>
  </div>
</template>
