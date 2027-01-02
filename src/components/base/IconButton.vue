<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

// to가 있으면 RouterLink로 그린다. active: 지금 보고 있는 화면·열린 창.
// tone: danger는 hover 시 빨강(로그아웃·삭제 등), outline(테두리)·solid(글자색으로 채움)는 둥근 소셜 로그인 버튼
// size: sm 28 · md 32 · lg 36 · xl 44 · 2xl 56(원)
const props = withDefaults(
  defineProps<{
    label: string
    active?: boolean
    tone?: 'default' | 'danger' | 'outline' | 'solid'
    size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl'
    to?: RouteLocationRaw
  }>(),
  { tone: 'default', size: 'md', to: undefined },
)

const SIZE = {
  sm: 'size-7 rounded-lg',
  md: 'size-8 rounded-lg',
  lg: 'size-9 rounded-lg',
  xl: 'size-11 rounded-lg',
  '2xl': 'size-14 rounded-full',
} as const

const toneClass = computed(() => {
  if (props.tone === 'outline') return 'border border-line-strong bg-surface text-fg hover:bg-surface-2'
  if (props.tone === 'solid') return 'bg-fg text-canvas hover:opacity-90'
  const color = props.active ? 'bg-surface-2 text-accent' : 'text-muted'
  if (props.tone === 'danger') return [color, 'hover:bg-danger/10 hover:text-danger']
  return [color, 'hover:bg-surface-2', !props.active && 'hover:text-fg']
})
</script>

<template>
  <component
    :is="to === undefined ? 'button' : RouterLink"
    v-bind="to === undefined ? { type: 'button' } : { to }"
    :aria-label="label"
    :title="label"
    class="relative inline-flex shrink-0 items-center justify-center transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50"
    :class="[SIZE[size], toneClass]"
  >
    <slot />
  </component>
</template>
