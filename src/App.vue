<script setup lang="ts">
import { onMounted } from 'vue'
import { RouterView } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import ToastContainer from '@/components/ToastContainer.vue'
import { useBoardStore } from '@/stores/board'

const boardStore = useBoardStore()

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
