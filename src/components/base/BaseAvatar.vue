<script setup lang="ts">
import { avatarInitial } from '@/utils/avatar'

// 이름 첫 글자를 보여주는 중립 원. 이름은 옆에 글자로 함께 표시하므로 보조기기에는 숨긴다.
// size: xs 24px(답글) / sm 26px(헤더) / md 28px(댓글·표) / lg 32px(글 작성자) / xl 56px(프로필)
withDefaults(
  defineProps<{ name: string | null | undefined; size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' }>(),
  { size: 'md' },
)

const SIZE = {
  xs: 'size-6 text-[11px]',
  sm: 'size-[26px] text-[11px]',
  md: 'size-7 text-xs',
  lg: 'size-8 text-[13px]',
  xl: 'size-14 text-[22px]',
} as const
</script>

<template>
  <span
    class="inline-flex shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 font-semibold text-fg"
    :class="SIZE[size]"
    aria-hidden="true"
  >
    {{ avatarInitial(name) }}
  </span>
</template>
