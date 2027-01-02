<script setup lang="ts">
import { RouterLink } from 'vue-router'

// 로그인·가입 화면 맨 아래의 글자 링크. strong: 더 눈에 띄어야 하는 쪽(회원가입, 로그인)
defineProps<{ to: string; strong?: boolean }>()
</script>

<template>
  <RouterLink
    :to="to"
    class="inline-flex min-h-11 items-center rounded-sm outline-none transition-colors hover:text-fg focus-visible:ring-2 focus-visible:ring-accent"
    :class="strong ? 'font-semibold text-fg' : 'text-muted'"
  >
    <slot />
  </RouterLink>
</template>
