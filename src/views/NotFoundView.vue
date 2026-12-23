<script setup lang="ts">
import { useRouter } from 'vue-router'
import BaseButton from '@/components/base/BaseButton.vue'

const router = useRouter()

// 앱 안에서 들어온 경우에만 뒤로 가고, 주소를 직접 연 경우에는 홈으로 보낸다
function goBack() {
  const state: unknown = window.history.state
  const hasBack = typeof state === 'object' && state !== null && 'back' in state && state.back != null
  if (hasBack) router.back()
  else router.push({ name: 'home' })
}
</script>

<template>
  <section
    aria-labelledby="not-found-title"
    class="flex flex-col items-center gap-5 px-4 pt-20 pb-28 text-center sm:pt-28"
  >
    <span class="font-mono text-[13px] text-muted">ERROR 404</span>
    <h1
      id="not-found-title"
      class="text-gradient pb-2 text-[clamp(96px,14vw,180px)] leading-[0.9] font-semibold tracking-[-0.07em]"
    >
      404<span class="sr-only"> 페이지를 찾을 수 없습니다</span>
    </h1>
    <p class="text-[17px] text-muted">요청하신 주소가 변경되었거나 존재하지 않습니다.</p>
    <div class="mt-2 flex flex-wrap justify-center gap-2.5">
      <BaseButton to="/">홈으로</BaseButton>
      <BaseButton variant="secondary" @click="goBack">이전 페이지</BaseButton>
    </div>
  </section>
</template>
