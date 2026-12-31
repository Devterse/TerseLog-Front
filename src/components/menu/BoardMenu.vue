<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import BoardIcon from '@/components/board/BoardIcon.vue'
import { useBoardStore } from '@/stores/board'

const route = useRoute()
const boardStore = useBoardStore()

// BoardView와 같은 규칙: 게시판 화면이면 주소의 id, 홈(/)이면 첫 게시판. 그 밖의 화면은 활성 없음
const activeBoardId = computed<number | null>(() => {
  if (route.name === 'board') return Number(route.params.boardId)
  if (route.name === 'home') return boardStore.boards[0]?.id ?? null
  return null
})
</script>

<template>
  <nav aria-label="게시판" class="flex flex-col gap-0.5">
    <RouterLink
      v-for="board in boardStore.boards"
      :key="board.id"
      :to="{ name: 'board', params: { boardId: board.id } }"
      :aria-current="activeBoardId === board.id ? 'page' : undefined"
      class="flex min-h-[52px] items-center gap-3.5 rounded-2xl px-4 py-2 text-base transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset"
      :class="activeBoardId === board.id ? 'bg-surface-2 font-bold text-fg' : 'font-medium text-fg hover:bg-surface-2'"
    >
      <BoardIcon :icon="board.icon" :class="activeBoardId === board.id ? 'text-accent' : 'text-fg-2'" />
      <span class="min-w-0 wrap-anywhere">{{ board.name }}</span>
    </RouterLink>
  </nav>
</template>
