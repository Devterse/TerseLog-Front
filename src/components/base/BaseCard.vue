<script setup lang="ts">
// default: surface + line + radius 16 + p-6
// elevated: 인증 폼 등 한 장짜리 패널(elevated 배경 + 그림자 + p-8)
// danger: 위험 영역(회원 탈퇴 등) — danger 톤 테두리·옅은 배경
// padding=none이면 안쪽 여백 없이(목록·표를 꽉 채울 때)
withDefaults(
  defineProps<{
    variant?: 'default' | 'elevated' | 'danger'
    as?: string
    padding?: 'none' | 'sm' | 'md' | 'lg'
  }>(),
  { variant: 'default', as: 'div', padding: undefined },
)

const PADDING = { none: 'p-0', sm: 'p-4', md: 'p-6', lg: 'p-8' } as const
const VARIANT = {
  default: 'border-line bg-surface',
  elevated: 'border-line bg-elevated shadow-overlay',
  danger: 'border-danger/25 bg-danger/4',
} as const
</script>

<template>
  <component
    :is="as"
    class="rounded-2xl border"
    :class="[VARIANT[variant], PADDING[padding ?? (variant === 'elevated' ? 'lg' : 'md')]]"
  >
    <slot />
  </component>
</template>
