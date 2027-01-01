<script setup lang="ts">
import { computed } from 'vue'
import type { ReminderLead } from '@/types/api'
import { reminderOptions } from '@/utils/reminder'

// 여러 개를 고를 수 있다. '안 함'은 모두 끈다
const props = defineProps<{ allDay: boolean }>()
const model = defineModel<ReminderLead[]>({ required: true })

const options = computed(() => reminderOptions(props.allDay))

function toggle(lead: ReminderLead) {
  model.value = model.value.includes(lead) ? model.value.filter((v) => v !== lead) : [...model.value, lead]
}

const PILL =
  'h-[38px] cursor-pointer rounded-full px-4 text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-elevated'
const pillState = (on: boolean) => (on ? 'bg-accent text-on-accent' : 'bg-surface-2 text-fg-2 hover:text-fg')
</script>

<template>
  <fieldset>
    <legend class="mb-2 text-[13px] text-fg-2">언제 알려 줄까요?</legend>
    <div class="flex flex-wrap gap-2">
      <button type="button" :aria-pressed="model.length === 0" :class="[PILL, pillState(model.length === 0)]" @click="model = []">
        안 함
      </button>
      <button
        v-for="option in options"
        :key="option.value"
        type="button"
        :aria-pressed="model.includes(option.value)"
        :class="[PILL, pillState(model.includes(option.value))]"
        @click="toggle(option.value)"
      >
        {{ option.label }}
      </button>
    </div>
  </fieldset>
</template>
