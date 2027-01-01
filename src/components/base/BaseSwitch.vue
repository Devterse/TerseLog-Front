<script setup lang="ts">
import { useId } from 'vue'

// 켜고 끄는 즉시 적용되는 설정. 폼에서 함께 제출하는 값은 BaseCheckbox를 쓴다
defineProps<{ label: string; description: string; disabled?: boolean }>()

const model = defineModel<boolean>({ required: true })
const id = useId()
</script>

<template>
  <div class="flex items-center justify-between gap-4">
    <div>
      <p :id="id" class="text-[15px] text-fg">{{ label }}</p>
      <p :id="`${id}-desc`" class="mt-1 text-[13px] text-muted">{{ description }}</p>
    </div>
    <button
      type="button"
      role="switch"
      :aria-checked="model"
      :aria-labelledby="id"
      :aria-describedby="`${id}-desc`"
      :disabled="disabled"
      class="h-7 w-12 shrink-0 cursor-pointer rounded-full p-[3px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-50"
      :class="model ? 'bg-accent' : 'bg-line-strong'"
      @click="model = !model"
    >
      <span class="block size-[22px] rounded-full bg-canvas transition-transform" :class="model && 'translate-x-5'" />
    </button>
  </div>
</template>
