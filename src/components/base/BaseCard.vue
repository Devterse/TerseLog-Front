<script setup lang="ts">
// default: surface + line + radius 24 + p-6
// danger: 위험 영역(회원 탈퇴 등) — danger 톤 테두리·옅은 배경
// padding=none이면 안쪽 여백 없이(목록·표를 꽉 채울 때)
withDefaults(
  defineProps<{
    variant?: 'default' | 'danger'
    as?: string
    padding?: 'none' | 'md'
  }>(),
  { variant: 'default', as: 'div', padding: 'md' },
)

const PADDING = { none: 'p-0', md: 'p-6' } as const
const VARIANT = {
  default: 'border-line bg-surface',
  danger: 'border-danger/25 bg-danger/4',
} as const
</script>

<template>
  <component
    :is="as"
    class="rounded-3xl border"
    :class="[VARIANT[variant], PADDING[padding]]"
  >
    <slot />
  </component>
</template>
