<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import ToastContainer from '@/components/ToastContainer.vue'
import LoadingState from '@/components/base/LoadingState.vue'
import { useBoardStore } from '@/stores/board'

const route = useRoute()
const boardStore = useBoardStore()

// 첫 화면은 세션 복원이 끝나야 열린다. 그동안 본문이 비어 보이지 않게 하되, 금방 끝나면 깜빡이지 않게 늦게 표시한다
const LOADING_DELAY_MS = 300
const opened = computed(() => route.matched.length > 0)
const delayPassed = ref(false)
const loadingTimer = window.setTimeout(() => {
  delayPassed.value = true
}, LOADING_DELAY_MS)
onBeforeUnmount(() => window.clearTimeout(loadingTimer))

onMounted(() => {
  boardStore.fetchBoards().catch(() => {
    // 각 뷰에서 오류 상태 표시
  })
})
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <AppHeader />
    <main class="flex-1">
      <LoadingState v-if="!opened && delayPassed" padding="lg" />
      <RouterView />
    </main>
    <footer class="border-t border-line">
      <div
        class="mx-auto flex max-w-[1080px] flex-wrap justify-between gap-2 px-4 py-6 text-[13px] text-subtle sm:px-6"
      >
        <span>© TerseLog</span>
        <span>간결하게 쓰고, 오래 읽히는 기록</span>
      </div>
    </footer>
    <ToastContainer />
  </div>
</template>
