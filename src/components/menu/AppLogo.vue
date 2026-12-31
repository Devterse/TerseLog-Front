<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <RouterLink
    to="/"
    class="inline-flex shrink-0 items-center gap-[9px] rounded-md font-semibold text-fg outline-none focus-visible:ring-2 focus-visible:ring-accent"
  >
    <!-- 이름 글씨까지가 로고다(JetBrains Mono 600 소문자). 기호는 탭 아이콘과 같은 파일 -->
    <img src="/favicon.svg" alt="" width="24" height="24" />
    <span class="font-mono text-[17px] tracking-[-0.055em]">terselog</span>
  </RouterLink>
</template>
