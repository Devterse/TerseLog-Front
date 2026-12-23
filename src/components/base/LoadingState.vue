<script setup lang="ts">
withDefaults(defineProps<{ message?: string; padding?: 'md' | 'lg' }>(), {
  message: '불러오는 중...',
  padding: 'md',
})
</script>

<template>
  <div
    role="status"
    class="flex items-center justify-center gap-2.5 text-sm text-muted"
    :class="padding === 'lg' ? 'py-12' : 'py-10'"
  >
    <span
      class="size-3.5 rounded-full border-2 border-line-strong border-t-accent animate-spin motion-reduce:animate-none"
      aria-hidden="true"
    />
    {{ message }}
  </div>
</template>
