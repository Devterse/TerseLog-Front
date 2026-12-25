<script setup lang="ts">
// 이동·재시도 버튼은 #action 슬롯에 넣는다
withDefaults(defineProps<{ message: string; title?: string; size?: 'md' | 'lg' }>(), {
  title: undefined,
  size: 'md',
})
</script>

<template>
  <div
    class="rounded-2xl border border-line bg-surface px-6 text-center"
    :class="size === 'lg' ? 'py-16' : 'py-14'"
  >
    <h3 v-if="title" class="mb-1.5 text-[15px] font-semibold tracking-tight text-fg">{{ title }}</h3>
    <p class="mb-5 text-sm whitespace-pre-line wrap-anywhere text-muted">{{ message }}</p>
    <slot name="action" />
  </div>
</template>
