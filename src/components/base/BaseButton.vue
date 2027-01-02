<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

// to가 있으면 RouterLink(같은 class)로 그린다. type·disabled·loading은 <button>일 때만 쓴다.
// 높이: xs 28 · sm 30 · md 36 · field 40(BaseInput md와 한 줄에 놓을 때) · lg 44 · xl 48(게시판 글쓰기, 큰 창의 버튼) · 2xl 56(로그인·가입 화면)
// soft: 테두리 없이 옅은 배경(큰 창의 취소)
// danger-ghost: 투명 + 빨간 글자(표 안 삭제·탈퇴), danger-outline: secondary 테두리 + 빨간 글자(상세 삭제 등)
// link: 배경·테두리·높이·패딩 없는 텍스트 링크(인증 화면 "로그인으로 돌아가기" 등). size·공통 버튼 class를 쓰지 않는다.
const props = withDefaults(
  defineProps<{
    variant?: 'primary' | 'soft' | 'secondary' | 'ghost' | 'danger' | 'danger-ghost' | 'danger-outline' | 'link'
    size?: 'xs' | 'sm' | 'md' | 'field' | 'lg' | 'xl' | '2xl'
    block?: boolean
    loading?: boolean
    type?: 'button' | 'submit'
    disabled?: boolean
    to?: RouteLocationRaw
  }>(),
  { variant: 'primary', size: 'md', block: false, loading: false, type: 'button', disabled: false, to: undefined },
)

const VARIANT = {
  primary: 'bg-accent text-on-accent hover:opacity-90',
  soft: 'bg-surface-2 text-fg-2 hover:text-fg',
  secondary: 'border border-line-strong bg-surface text-fg hover:bg-surface-2',
  ghost: 'text-fg-2 hover:bg-surface-2 hover:text-fg',
  danger: 'bg-danger-solid text-on-danger hover:bg-danger-solid-hover',
  'danger-ghost': 'text-danger hover:bg-danger/8',
  'danger-outline': 'border border-line-strong bg-surface text-danger hover:bg-danger/8',
} as const

const SIZE = {
  xs: 'h-7 px-2.5 rounded-[7px] text-xs',
  sm: 'h-[30px] px-3 rounded-[7px] text-[13px]',
  md: 'h-9 px-3.5 rounded-lg text-[13px]',
  field: 'h-10 px-4 rounded-lg text-sm',
  lg: 'h-11 px-5 rounded-[10px] text-[15px]',
  xl: 'h-12 px-5 rounded-2xl text-base',
  '2xl': 'h-14 px-5 rounded-[14px] text-[17px] font-semibold',
} as const

const LINK_CLASS =
  'cursor-pointer rounded text-[13px] text-fg-2 transition-colors outline-none hover:text-fg focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50'

const classes = computed(() => {
  if (props.variant === 'link') return [LINK_CLASS, props.block && 'w-full']
  return [
    'inline-flex items-center justify-center gap-1.5 font-medium whitespace-nowrap cursor-pointer transition-[background-color,color,opacity] outline-none',
    'focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
    'disabled:cursor-not-allowed disabled:opacity-50',
    VARIANT[props.variant],
    SIZE[props.size],
    props.block && 'w-full',
  ]
})
</script>

<template>
  <RouterLink v-if="to !== undefined" :to="to" :class="classes">
    <slot />
  </RouterLink>
  <button v-else :type="type" :class="classes" :disabled="disabled || loading" :aria-busy="loading || undefined">
    <slot />
  </button>
</template>
