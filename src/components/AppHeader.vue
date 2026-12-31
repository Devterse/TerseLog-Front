<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { isNavigationFailure, NavigationFailureType, RouterLink, useRoute, useRouter } from 'vue-router'
import { LogOut, Moon, Shield, Sun } from '@lucide/vue'
import BaseAvatar from '@/components/base/BaseAvatar.vue'
import IconButton from '@/components/base/IconButton.vue'
import { useAuthStore } from '@/stores/auth'
import { useBoardStore } from '@/stores/board'
import { useThemeStore } from '@/stores/theme'
import { useToastStore } from '@/stores/toast'
import { getErrorMessage } from '@/utils/error'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const boardStore = useBoardStore()
const theme = useThemeStore()
const toast = useToastStore()

const isDark = computed(() => theme.mode === 'dark')
// BoardView와 같은 규칙: 게시판 화면이면 주소의 id, 홈(/)이면 첫 게시판. 그 밖의 화면은 활성 없음
const activeBoardId = computed<number | null>(() => {
  if (route.name === 'board') return Number(route.params.boardId)
  if (route.name === 'home') return boardStore.boards[0]?.id ?? null
  return null
})

// 게시판 내비가 넘치면 가로 스크롤 + 가장자리 페이드, 활성 게시판이 보이도록 스크롤을 맞춘다
const navRef = ref<HTMLElement | null>(null)
const fadeStart = ref(false)
const fadeEnd = ref(false)

function updateFade() {
  const el = navRef.value
  if (!el) return
  fadeStart.value = el.scrollLeft > 2
  fadeEnd.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 2
}

function revealActive() {
  const el = navRef.value
  const active = el?.querySelector<HTMLElement>('[aria-current="page"]')
  if (!el || !active) return updateFade()
  // nav가 relative라 offsetLeft는 nav 안쪽 기준(스크롤과 무관)
  const left = active.offsetLeft
  const right = left + active.offsetWidth
  if (left < el.scrollLeft) el.scrollLeft = Math.max(0, left - 24)
  else if (right > el.scrollLeft + el.clientWidth) el.scrollLeft = right - el.clientWidth + 24
  updateFade()
}

let resizeObserver: ResizeObserver | null = null
onMounted(() => {
  resizeObserver = new ResizeObserver(() => updateFade())
  watch(
    navRef,
    (el, prev) => {
      if (prev) resizeObserver?.unobserve(prev)
      if (el) resizeObserver?.observe(el)
    },
    { immediate: true },
  )
})
onBeforeUnmount(() => resizeObserver?.disconnect())

watch(
  [activeBoardId, () => boardStore.boards.length, navRef],
  () => nextTick(revealActive),
  { immediate: true },
)

async function handleLogout() {
  // 먼저 이동한다. 쓰던 글이 있어 이동을 취소하면 로그아웃도 하지 않는다
  const failure = await router.push({ name: 'home' })
  if (isNavigationFailure(failure, NavigationFailureType.aborted)) return
  try {
    await auth.logout()
    toast.info('로그아웃되었습니다.')
  } catch (err) {
    toast.error(getErrorMessage(err, '로그아웃하지 못했습니다. 다시 시도해 주세요.'))
  }
}
</script>

<template>
  <header class="glass sticky top-0 z-40">
    <div
      class="mx-auto flex min-h-[60px] max-w-[1080px] flex-wrap items-center justify-between gap-x-2 gap-y-0 px-4 sm:flex-nowrap sm:gap-x-7 sm:px-6"
    >
      <!-- 좁은 폰(320px)에서도 한 줄에 들어가게 간격을 줄인다. 그래도 줄이 바뀌면 my-3이 로고의 위아래 여백을 지킨다 -->
      <RouterLink
        to="/"
        class="my-3 inline-flex shrink-0 items-center gap-[9px] rounded-md font-semibold text-fg outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <!-- 이름 글씨까지가 로고다(JetBrains Mono 600 소문자). 기호는 탭 아이콘과 같은 파일 -->
        <img src="/favicon.svg" alt="" width="24" height="24" />
        <span class="font-mono text-base tracking-[-0.055em]">terselog</span>
      </RouterLink>

      <!-- 게시판 내비: 데스크톱은 로고 옆, 모바일은 아래 줄에서 가로 스크롤 -->
      <nav
        v-if="boardStore.boards.length > 0"
        ref="navRef"
        aria-label="게시판"
        :data-fade-start="fadeStart || undefined"
        :data-fade-end="fadeEnd || undefined"
        class="no-scrollbar fade-edges relative order-last -mx-4 flex w-[calc(100%+2rem)] gap-[22px] overflow-x-auto px-4 pb-3 text-sm sm:order-none sm:mx-0 sm:w-auto sm:min-w-0 sm:flex-1 sm:px-0 sm:pb-0"
        @scroll.passive="updateFade"
      >
        <RouterLink
          v-for="board in boardStore.boards"
          :key="board.id"
          :to="{ name: 'board', params: { boardId: board.id } }"
          :aria-current="activeBoardId === board.id ? 'page' : undefined"
          class="shrink-0 whitespace-nowrap rounded-sm py-1 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent"
          :class="activeBoardId === board.id ? 'text-fg' : 'text-muted hover:text-fg'"
        >
          {{ board.name }}
        </RouterLink>
      </nav>
      <span v-else class="hidden flex-1 sm:block" />

      <div class="flex shrink-0 items-center gap-1 py-3 sm:gap-2">
        <template v-if="auth.isAuthenticated && auth.user">
          <RouterLink
            v-if="auth.isAdmin"
            to="/admin"
            class="inline-flex h-[34px] items-center gap-1.5 rounded-lg px-2 text-sm text-fg-2 transition-colors hover:text-fg outline-none focus-visible:ring-2 focus-visible:ring-accent sm:px-2.5"
            aria-label="관리자"
          >
            <Shield :size="15" aria-hidden="true" />
            <span class="hidden sm:inline">관리자</span>
          </RouterLink>

          <RouterLink
            to="/settings"
            class="inline-flex h-[34px] min-w-0 items-center gap-2 rounded-lg px-1.5 text-sm text-fg-2 transition-colors hover:text-fg outline-none focus-visible:ring-2 focus-visible:ring-accent"
            :aria-label="`${auth.user.nickname} 계정 설정`"
          >
            <BaseAvatar :name="auth.user.nickname" size="sm" />
            <span class="hidden max-w-[120px] truncate sm:inline">{{ auth.user.nickname }}</span>
          </RouterLink>

          <IconButton label="로그아웃" tone="danger" @click="handleLogout">
            <LogOut :size="15" />
          </IconButton>
        </template>

        <!-- 첫 복원이 끝나 로그인 여부를 알 때까지는 비워 둔다. 회원가입은 로그인 화면에 있다 -->
        <RouterLink
          v-else-if="auth.initialized || auth.restoreAttempted"
          to="/login"
          class="inline-flex h-[34px] items-center rounded-lg px-1.5 text-sm text-fg-2 transition-colors hover:text-fg outline-none focus-visible:ring-2 focus-visible:ring-accent sm:px-3"
        >
          로그인
        </RouterLink>

        <IconButton :label="isDark ? '라이트 모드로 전환' : '다크 모드로 전환'" @click="theme.toggle()">
          <Sun v-if="isDark" :size="16" />
          <Moon v-else :size="16" />
        </IconButton>
      </div>
    </div>
  </header>
</template>
