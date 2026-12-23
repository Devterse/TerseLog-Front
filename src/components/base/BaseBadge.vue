<script setup lang="ts">
// 알약 배지.
// - dot=true면 앞에 상태 점(배지와 같은 색). dotVariant를 주면 그 색의 점을 그린다(dot 생략 가능)
//   예: <BaseBadge size="md" dot-variant="accent">새 글 …</BaseBadge> → 중립 배지 + accent glow 점
// - size: xs 20px·11px(기본) / sm 26px·12px / md 30px·13px
type Tone = 'default' | 'accent' | 'danger' | 'success' | 'warning'

const props = withDefaults(
  defineProps<{
    variant?: Tone
    size?: 'xs' | 'sm' | 'md'
    dot?: boolean
    dotVariant?: Tone
  }>(),
  { variant: 'default', size: 'xs', dot: false, dotVariant: undefined },
)

const VARIANT = {
  default: 'border border-line bg-surface text-fg-2',
  accent: 'bg-accent/14 text-accent',
  danger: 'bg-danger/12 text-danger',
  success: 'bg-success/12 text-success',
  warning: 'bg-warning/12 text-warning',
} as const
const DOT = {
  default: 'bg-muted',
  accent: 'bg-accent shadow-[0_0_10px_var(--color-accent)]',
  danger: 'bg-danger',
  success: 'bg-success',
  warning: 'bg-warning',
} as const
const SIZE = {
  xs: 'h-5 px-2 text-[11px] gap-1.5',
  sm: 'h-[26px] px-2.5 text-xs gap-1.5',
  md: 'h-[30px] px-3 text-[13px] gap-2',
} as const
</script>

<template>
  <span
    class="inline-flex shrink-0 items-center rounded-full font-medium whitespace-nowrap"
    :class="[VARIANT[variant], SIZE[size]]"
  >
    <span
      v-if="dot || props.dotVariant"
      class="size-1.5 shrink-0 rounded-full"
      :class="DOT[props.dotVariant ?? variant]"
      aria-hidden="true"
    />
    <slot />
  </span>
</template>
