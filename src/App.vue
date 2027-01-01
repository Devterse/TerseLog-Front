<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import ToastContainer from '@/components/ToastContainer.vue'
import LoadingState from '@/components/base/LoadingState.vue'
import AppSidebar from '@/components/menu/AppSidebar.vue'
import MobileMenu from '@/components/menu/MobileMenu.vue'
import NotificationPanel from '@/components/menu/NotificationPanel.vue'
import { useNotificationPolling } from '@/composables/useNotificationPolling'
import { useBoardStore } from '@/stores/board'

const route = useRoute()
const boardStore = useBoardStore()
useNotificationPolling()

// 첫 화면은 세션 복원이 끝나야 열린다. 그동안 본문이 비어 보이지 않게 하되, 금방 끝나면 깜빡이지 않게 늦게 표시한다
const LOADING_DELAY_MS = 300
const opened = computed(() => route.matched.length > 0)
// 로그인·가입 화면에는 메뉴가 없다. 첫 화면이 정해지기 전에도 그리지 않아야 로그인 화면 앞에 메뉴가 잠깐 비치지 않는다
const showMenu = computed(() => opened.value && !route.meta.noMenu)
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
  <div class="min-h-screen lg:flex">
    <template v-if="showMenu">
      <MobileMenu />
      <AppSidebar />
      <NotificationPanel />
    </template>
    <div
      class="flex min-w-0 flex-1 flex-col lg:min-h-screen"
      :class="showMenu ? 'min-h-[calc(100dvh-60px)]' : 'min-h-dvh'"
    >
      <main class="flex-1">
        <LoadingState v-if="!opened && delayPassed" padding="lg" />
        <RouterView />
      </main>
      <footer class="border-t border-line">
        <div
          class="mx-auto flex max-w-[1080px] flex-wrap justify-between gap-2 px-4 py-6 text-[13px] text-subtle sm:px-6"
        >
          <span>© TerseLog</span>
          <nav aria-label="약관과 정책" class="flex gap-4">
            <RouterLink
              to="/terms"
              class="rounded-sm outline-none underline-offset-4 hover:text-fg hover:underline focus-visible:ring-2 focus-visible:ring-accent"
              >이용약관</RouterLink
            >
            <RouterLink
              to="/privacy"
              class="font-semibold rounded-sm outline-none underline-offset-4 hover:text-fg hover:underline focus-visible:ring-2 focus-visible:ring-accent"
              >개인정보 처리방침</RouterLink
            >
          </nav>
          <!-- 같은 문구가 로그인 화면 제목 아래에 있다 -->
          <span v-if="!route.meta.noMenu">간결하게 쓰고, 오래 읽히는 기록</span>
        </div>
      </footer>
    </div>
    <ToastContainer />
  </div>
</template>
