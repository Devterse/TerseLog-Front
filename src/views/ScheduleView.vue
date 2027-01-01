<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import ErrorState from '@/components/base/ErrorState.vue'
import LoadingState from '@/components/base/LoadingState.vue'
import DayAgenda from '@/components/schedule/DayAgenda.vue'
import MonthCalendar from '@/components/schedule/MonthCalendar.vue'
import ScheduleModal from '@/components/schedule/ScheduleModal.vue'
import UpcomingList from '@/components/schedule/UpcomingList.vue'
import { useCalendar } from '@/composables/useCalendar'
import type { ScheduleResponse } from '@/types/api'
import { isDate } from '@/utils/calendar'

const route = useRoute()

// 알림을 누르면 ?date=로 그날을 열어 준다
const queryDate = () => (isDate(route.query.date) ? route.query.date : undefined)
const { today, month, selectedDate, monthly, ahead, counts, daySchedules, upcoming, moveMonth, showDate, reload } =
  useCalendar(queryDate())
// 날짜가 아니라 query를 본다. 같은 알림을 다시 누르면 날짜는 같고 query 객체만 바뀐다
watch(
  () => route.query,
  () => {
    const date = queryDate()
    if (date) showDate(date)
  },
)

const error = computed(() => monthly.error.value ?? ahead.error.value)
const firstLoading = computed(() => !monthly.data.value && !ahead.data.value && (monthly.loading.value || ahead.loading.value))

const modalOpen = ref(false)
const editing = ref<ScheduleResponse | null>(null)

function openModal(schedule: ScheduleResponse | null) {
  editing.value = schedule
  modalOpen.value = true
}

const ARROW =
  'inline-flex size-11 cursor-pointer items-center justify-center rounded-2xl bg-surface text-fg-2 transition-colors outline-none hover:text-fg focus-visible:ring-2 focus-visible:ring-accent'
</script>

<template>
  <div class="mx-auto max-w-[1000px] px-5 pt-8 pb-24 sm:px-8 sm:pt-14">
    <div class="mb-6 flex items-center justify-between gap-3 max-[359px]:flex-wrap">
      <h1
        class="text-2xl font-bold tracking-[-0.03em] whitespace-nowrap text-fg max-[359px]:w-full min-[400px]:text-[28px] sm:text-[34px]"
        aria-live="polite"
      >
        {{ Number(month.slice(5)) }}월 <span class="font-semibold text-muted">{{ month.slice(0, 4) }}</span>
      </h1>
      <div class="flex gap-2">
        <button type="button" aria-label="이전 달" :class="ARROW" @click="moveMonth(-1)">
          <ChevronLeft :size="19" aria-hidden="true" />
        </button>
        <button type="button" aria-label="다음 달" :class="ARROW" @click="moveMonth(1)">
          <ChevronRight :size="19" aria-hidden="true" />
        </button>
        <BaseButton size="xl" @click="openModal(null)">새 일정</BaseButton>
      </div>
    </div>

    <LoadingState v-if="firstLoading" padding="lg" />
    <ErrorState v-else-if="error" :message="error">
      <template #action><BaseButton variant="secondary" @click="reload">다시 시도</BaseButton></template>
    </ErrorState>
    <div v-else class="grid items-start gap-4 xl:grid-cols-[1.08fr_1fr]">
      <BaseCard as="section" class="xl:col-start-2">
        <DayAgenda :date="selectedDate" :is-today="selectedDate === today" :schedules="daySchedules" @open="openModal" />
      </BaseCard>
      <BaseCard as="section" aria-label="달력" class="xl:col-start-1 xl:row-span-2 xl:row-start-1">
        <MonthCalendar v-model="selectedDate" :month="month" :today="today" :counts="counts" />
      </BaseCard>
      <BaseCard as="section" class="xl:col-start-2">
        <UpcomingList :today="today" :schedules="upcoming" @open="openModal" />
      </BaseCard>
    </div>

    <ScheduleModal :open="modalOpen" :schedule="editing" :date="selectedDate" @close="modalOpen = false" @saved="reload" />
  </div>
</template>
