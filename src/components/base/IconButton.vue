<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from 'vue-router'

// to가 있으면 RouterLink로 그린다. active: 지금 보고 있는 화면·열린 창. tone=danger: hover 시 빨강(로그아웃·삭제 등). size: sm 28 · md 32 · lg 36 · xl 44
withDefaults(
  defineProps<{ label: string; active?: boolean; tone?: 'default' | 'danger'; size?: 'sm' | 'md' | 'lg' | 'xl'; to?: RouteLocationRaw }>(),
  { tone: 'default', size: 'md', to: undefined },
)

const SIZE = { sm: 'size-7', md: 'size-8', lg: 'size-9', xl: 'size-11' } as const
</script>

<template>
  <component
    :is="to === undefined ? 'button' : RouterLink"
    v-bind="to === undefined ? { type: 'button' } : { to }"
    :aria-label="label"
    :title="label"
    class="relative inline-flex shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50"
    :class="[
      SIZE[size],
      active ? 'bg-surface-2 text-accent' : 'text-muted',
      tone === 'danger' ? 'hover:bg-danger/10 hover:text-danger' : ['hover:bg-surface-2', !active && 'hover:text-fg'],
    ]"
  >
    <slot />
  </component>
</template>
