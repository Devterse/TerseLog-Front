<script setup lang="ts">
// tone=danger: hover 시 빨강(로그아웃·삭제 등). size: sm 28 · md 32 · lg 36
withDefaults(defineProps<{ label: string; tone?: 'default' | 'danger'; size?: 'sm' | 'md' | 'lg' }>(), {
  tone: 'default',
  size: 'md',
})
</script>

<template>
  <button
    type="button"
    :aria-label="label"
    :title="label"
    class="inline-flex shrink-0 items-center justify-center rounded-lg text-muted transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50"
    :class="[
      size === 'sm' ? 'size-7' : size === 'lg' ? 'size-9' : 'size-8',
      tone === 'danger' ? 'hover:bg-danger/10 hover:text-danger' : 'hover:bg-surface-2 hover:text-fg',
    ]"
  >
    <slot />
  </button>
</template>
