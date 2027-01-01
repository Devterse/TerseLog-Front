<script setup lang="ts">
// surface + line + radius 24 + p-6
// padding=none이면 안쪽 여백 없이(목록·표를 꽉 채울 때)
withDefaults(
  defineProps<{
    as?: string
    padding?: 'none' | 'md'
  }>(),
  { as: 'div', padding: 'md' },
)

const PADDING = { none: 'p-0', md: 'p-6' } as const
</script>

<template>
  <component
    :is="as"
    class="rounded-3xl border border-line bg-surface"
    :class="PADDING[padding]"
  >
    <slot />
  </component>
</template>
