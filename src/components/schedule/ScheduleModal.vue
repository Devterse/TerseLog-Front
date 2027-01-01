<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { scheduleApi } from '@/api/schedule'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCheckbox from '@/components/base/BaseCheckbox.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import ReminderPicker from '@/components/schedule/ReminderPicker.vue'
import { useSubmit } from '@/composables/useSubmit'
import { useToastStore } from '@/stores/toast'
import type { ReminderLead, ScheduleRepeat, ScheduleResponse } from '@/types/api'
import { addDays, dayOf, isDate, koreaNow, weekdayOf } from '@/utils/calendar'
import { LIMITS } from '@/utils/validation'

// schedule이 null이면 새 일정(날짜는 date), 있으면 수정
const props = defineProps<{ open: boolean; schedule: ScheduleResponse | null; date: string }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const toast = useToastStore()
const form = reactive({
  title: '',
  date: '',
  time: '',
  allDay: false,
  memo: '',
  repeat: 'NONE' as ScheduleRepeat,
  reminders: [] as ReminderLead[],
})
const confirmingDelete = ref(false)
const isRepeating = computed(() => props.schedule !== null && props.schedule.repeat !== 'NONE')

const repeatOptions = computed<{ value: ScheduleRepeat; label: string }[]>(() => {
  const date = isDate(form.date) ? form.date : null
  return [
    { value: 'NONE', label: '반복 안 함' },
    { value: 'DAILY', label: '매일' },
    { value: 'WEEKLY', label: date ? `매주 ${weekdayOf(date)}요일` : '매주' },
    { value: 'MONTHLY', label: date ? `매달 ${dayOf(date)}일` : '매달' },
    { value: 'YEARLY', label: date ? `매년 ${Number(date.slice(5, 7))}월 ${dayOf(date)}일` : '매년' },
  ]
})

// 새 일정은 다음 정각으로 채운다. 밤 11시대의 오늘이면 내일 0시다(오늘 0시는 이미 지나 알림이 오지 않는다)
function nextHour() {
  const { date, hour } = koreaNow()
  return {
    date: hour === 23 && props.date === date ? addDays(date, 1) : props.date,
    time: `${String((hour + 1) % 24).padStart(2, '0')}:00`,
  }
}

function fillForm(schedule: ScheduleResponse | null) {
  const next = nextHour()
  form.title = schedule?.title ?? ''
  form.date = schedule?.startDate ?? next.date
  form.time = schedule?.time ?? next.time
  form.allDay = schedule !== null && schedule.time === null
  form.memo = schedule?.memo ?? ''
  form.repeat = schedule?.repeat ?? 'NONE'
  form.reminders = schedule ? [...schedule.reminders] : ['ONE_HOUR']
}

watch(
  () => props.open,
  (open) => {
    if (!open) return
    fillForm(props.schedule)
    confirmingDelete.value = false
    clearErrors()
  },
)

// 종일과 시각이 있는 일정은 고를 수 있는 알림이 다르다. 알림을 받던 일정이면 기본 알림으로 바꿔 둔다
function changeAllDay(allDay: boolean) {
  form.allDay = allDay
  if (form.reminders.length > 0) form.reminders = [allDay ? 'DAY_OF' : 'ONE_HOUR']
}

const { submitting, error, fieldErrors, submit, setFieldError, hasFieldErrors, clearErrors } = useSubmit(
  async (action: () => Promise<unknown>, message: string) => {
    await action()
    toast.success(message)
    emit('close')
    emit('saved')
  },
  { fallbackError: '일정을 저장하지 못했습니다.' },
)

async function handleSave() {
  clearErrors()
  if (!form.title.trim()) setFieldError('title', '제목을 입력해주세요.')
  if (!isDate(form.date)) setFieldError('date', '날짜를 골라주세요.')
  if (!form.allDay && !form.time) setFieldError('time', '시간을 골라주세요.')
  if (hasFieldErrors.value) return
  const payload = {
    title: form.title.trim(),
    memo: form.memo.trim(),
    date: form.date,
    time: form.allDay ? null : form.time.slice(0, 5),
    repeat: form.repeat,
    reminders: form.reminders,
  }
  const { schedule } = props
  if (schedule) await submit(() => scheduleApi.update(schedule.id, payload), '일정을 수정했습니다.')
  else await submit(() => scheduleApi.create(payload), '일정을 추가했습니다.')
}

async function handleDelete(schedule: ScheduleResponse) {
  clearErrors()
  await submit(() => scheduleApi.remove(schedule.id), '일정을 삭제했습니다.')
}
</script>

<template>
  <BaseModal
    :open="open"
    size="lg"
    :title="schedule ? '일정 수정' : '새 일정'"
    :description="isRepeating ? '반복하는 일정이라 바꾸면 모든 날이 함께 바뀌어요.' : undefined"
    :closable="!submitting"
    @close="emit('close')"
  >
    <AlertBox v-if="error" size="sm" class="mb-4">{{ error }}</AlertBox>

    <form class="space-y-[18px]" novalidate @submit.prevent="handleSave">
      <BaseInput
        id="schedule-title"
        v-model="form.title"
        label="제목"
        size="xl"
        :maxlength="LIMITS.SCHEDULE_TITLE_MAX"
        :error="fieldErrors.title"
        placeholder="예: 치과 예약"
      />
      <div>
        <div class="flex gap-2.5">
          <BaseInput
            id="schedule-date"
            v-model="form.date"
            type="date"
            label="날짜"
            size="xl"
            min="2000-01-01"
            max="2100-12-31"
            class="min-w-0 flex-6"
            :error="fieldErrors.date"
          />
          <BaseInput
            v-if="!form.allDay"
            id="schedule-time"
            v-model="form.time"
            type="time"
            label="시간"
            size="xl"
            class="min-w-0 flex-5"
            :error="fieldErrors.time"
          />
        </div>
        <BaseCheckbox :model-value="form.allDay" class="mt-2.5" @update:model-value="changeAllDay">종일</BaseCheckbox>
      </div>
      <BaseInput
        id="schedule-memo"
        v-model="form.memo"
        label="메모"
        size="xl"
        :maxlength="LIMITS.SCHEDULE_MEMO_MAX"
        :error="fieldErrors.memo"
      />
      <BaseSelect id="schedule-repeat" v-model="form.repeat" size="xl" label="반복">
        <option v-for="option in repeatOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </BaseSelect>
      <ReminderPicker v-model="form.reminders" :all-day="form.allDay" />

      <div v-if="schedule && confirmingDelete" class="pt-1.5" role="group" aria-label="삭제 확인">
        <p class="mb-3 text-sm text-fg">
          {{ isRepeating ? '반복하는 모든 날이 지워져요. 삭제할까요?' : '이 일정을 삭제할까요?' }}
        </p>
        <div class="flex gap-2">
          <BaseButton variant="soft" size="xl" class="flex-1" :disabled="submitting" @click="confirmingDelete = false">
            아니요
          </BaseButton>
          <BaseButton variant="danger" size="xl" class="flex-1" :loading="submitting" @click="handleDelete(schedule)">
            삭제하기
          </BaseButton>
        </div>
      </div>
      <div v-else class="flex gap-2 pt-1.5">
        <BaseButton v-if="schedule" variant="danger-ghost" size="xl" :disabled="submitting" @click="confirmingDelete = true">
          삭제
        </BaseButton>
        <BaseButton variant="soft" size="xl" class="flex-1" :disabled="submitting" @click="emit('close')">취소</BaseButton>
        <BaseButton type="submit" size="xl" class="flex-2" :loading="submitting">
          {{ submitting ? '저장 중...' : schedule ? '저장' : '추가' }}
        </BaseButton>
      </div>
    </form>
  </BaseModal>
</template>
