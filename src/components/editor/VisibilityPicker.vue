<script setup lang="ts">
import { Globe, Lock } from '@lucide/vue'
import type { PostVisibility } from '@/types/api'

// 글을 볼 수 있는 사람을 고른다
const model = defineModel<PostVisibility>({ required: true })

const OPTIONS = [
  { value: 'PUBLIC', label: '모두에게 공개', icon: Globe },
  { value: 'PRIVATE', label: '나만 보기', icon: Lock },
] as const
</script>

<template>
  <fieldset class="grid grid-cols-2 gap-2.5 sm:max-w-[480px]">
    <legend class="sr-only">공개 범위</legend>
    <label
      v-for="option in OPTIONS"
      :key="option.value"
      class="flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-3 transition-colors focus-within:ring-2 focus-within:ring-accent"
      :class="model === option.value ? 'border-accent bg-accent/8' : 'border-line hover:border-line-strong'"
    >
      <input v-model="model" type="radio" name="visibility" :value="option.value" class="sr-only" />
      <component
        :is="option.icon"
        :size="16"
        class="shrink-0"
        :class="model === option.value ? 'text-accent' : 'text-muted'"
        aria-hidden="true"
      />
      <span class="min-w-0 text-sm font-medium text-fg">{{ option.label }}</span>
    </label>
  </fieldset>
</template>
