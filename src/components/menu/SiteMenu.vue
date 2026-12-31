<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { House } from '@lucide/vue'
import BoardIcon from '@/components/board/BoardIcon.vue'
import { useBoardStore } from '@/stores/board'

const route = useRoute()
const boardStore = useBoardStore()

const isHome = computed(() => route.name === 'home')
const activeBoardId = computed(() => (route.name === 'board' ? Number(route.params.boardId) : null))

const LINK =
  'flex min-h-[52px] items-center gap-3.5 rounded-2xl px-4 py-2 text-base text-fg transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset'
const linkState = (active: boolean) => (active ? 'bg-surface-2 font-bold' : 'font-medium hover:bg-surface-2')
const iconState = (active: boolean) => (active ? 'text-accent' : 'text-fg-2')
</script>

<template>
  <nav aria-label="홈과 게시판" class="flex flex-col gap-0.5">
    <RouterLink to="/" :aria-current="isHome ? 'page' : undefined" :class="[LINK, linkState(isHome)]">
      <House :size="21" :stroke-width="1.75" class="shrink-0" :class="iconState(isHome)" aria-hidden="true" />
      홈
    </RouterLink>
    <p v-if="boardStore.boards.length > 0" class="px-4 pt-5 pb-2 text-sm font-semibold text-muted">게시판</p>
    <RouterLink
      v-for="board in boardStore.boards"
      :key="board.id"
      :to="{ name: 'board', params: { boardId: board.id } }"
      :aria-current="activeBoardId === board.id ? 'page' : undefined"
      :class="[LINK, linkState(activeBoardId === board.id)]"
    >
      <BoardIcon :icon="board.icon" :class="iconState(activeBoardId === board.id)" />
      <span class="min-w-0 wrap-anywhere">{{ board.name }}</span>
    </RouterLink>
  </nav>
</template>
