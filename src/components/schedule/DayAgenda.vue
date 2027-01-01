<script setup lang="ts">
import type { ScheduleResponse } from '@/types/api'
import { dayOf, weekdayOf } from '@/utils/calendar'
import { reminderSummary } from '@/utils/reminder'

// 고른 날의 일정. 처음에는 오늘이다
defineProps<{ date: string; isToday: boolean; schedules: ScheduleResponse[] }>()
const emit = defineEmits<{ open: [schedule: ScheduleResponse] }>()
</script>

<template>
  <div>
    <h2 class="text-[17px] font-bold text-fg">
      <template v-if="isToday">오늘</template>
      <span :class="isToday && 'ml-2 text-[15px] font-normal text-muted'">{{ dayOf(date) }}일 {{ weekdayOf(date) }}요일</span>
    </h2>
    <p v-if="schedules.length === 0" class="pt-3 pb-1 text-sm text-muted">일정이 없어요.</p>
    <ul v-else class="mt-2.5 -mb-2">
      <li v-for="schedule in schedules" :key="schedule.id">
        <button
          type="button"
          class="-mx-3 flex min-h-12 w-[calc(100%+1.5rem)] cursor-pointer items-center gap-4 rounded-2xl px-3 py-2 text-left transition-colors outline-none hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-accent"
          @click="emit('open', schedule)"
        >
          <span class="w-11 shrink-0 text-[15px] font-semibold text-accent tabular-nums">{{ schedule.time ?? '종일' }}</span>
          <span class="min-w-0 flex-1 font-semibold wrap-anywhere text-fg">{{ schedule.title }}</span>
          <span class="max-w-[40%] shrink-0 text-right text-[13px] break-keep text-muted">
            {{ reminderSummary(schedule.reminders, schedule.time === null) }}
          </span>
        </button>
      </li>
    </ul>
  </div>
</template>
