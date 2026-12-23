<script setup lang="ts">
// size=sm: 카드·섹션 안의 작은 빈 상태(py-10)
withDefaults(defineProps<{ title?: string; message?: string; size?: 'sm' | 'md' }>(), {
  title: undefined,
  message: undefined,
  size: 'md',
})
</script>

<template>
  <div
    class="rounded-2xl border border-dashed border-line-strong bg-surface px-6 text-center"
    :class="size === 'sm' ? 'py-10' : 'py-16'"
  >
    <div v-if="$slots.icon" class="mx-auto mb-4 inline-flex size-10 items-center justify-center rounded-xl border border-line bg-surface-2 text-muted">
      <slot name="icon" />
    </div>
    <h3 v-if="title" class="mb-1.5 text-[15px] font-semibold tracking-tight text-fg">{{ title }}</h3>
    <p v-if="message" class="mb-5 text-sm text-muted">{{ message }}</p>
    <slot name="action" />
  </div>
</template>
