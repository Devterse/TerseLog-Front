<script setup lang="ts">
import { computed } from 'vue'
import { dayOf, formatDay, monthDays, weekdayOf } from '@/utils/calendar'

// counts: 날짜별 일정 수. 일정이 있는 날은 옅은 색 원으로 표시한다
const props = defineProps<{ month: string; today: string; counts: Map<string, number> }>()
const selected = defineModel<string>({ required: true })

const WEEK = ['일', '월', '화', '수', '목', '금', '토']
const days = computed(() => monthDays(props.month))
// 1일이 자기 요일 칸에서 시작하게 한다
const firstColumn = computed(() => WEEK.indexOf(weekdayOf(days.value[0])) + 1)

function dayClass(date: string) {
  if (date === props.today) return 'bg-accent font-bold text-on-accent'
  if (props.counts.has(date)) return 'bg-accent/15 font-bold text-fg'
  return 'text-fg-2 hover:bg-surface-2'
}

function dayLabel(date: string) {
  const count = props.counts.get(date)
  return `${formatDay(date, props.today)} ${weekdayOf(date)}요일${date === props.today ? ', 오늘' : ''}, ${count ? `일정 ${count}개` : '일정 없음'}`
}
</script>

<template>
  <div class="grid grid-cols-7 justify-items-center gap-y-1.5 sm:gap-y-2.5 xl:gap-y-[17px]">
    <span v-for="name in WEEK" :key="name" class="pb-2 text-[13px] text-muted" aria-hidden="true">{{ name }}</span>
    <button
      v-for="(date, index) in days"
      :key="date"
      type="button"
      :aria-label="dayLabel(date)"
      :aria-pressed="date === selected"
      :style="index === 0 ? { gridColumnStart: firstColumn } : undefined"
      class="flex size-11 cursor-pointer items-center justify-center rounded-full text-[15px] tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
      :class="[dayClass(date), date === selected && date !== today && 'ring-2 ring-accent/60']"
      @click="selected = date"
    >
      {{ dayOf(date) }}
    </button>
  </div>
</template>
