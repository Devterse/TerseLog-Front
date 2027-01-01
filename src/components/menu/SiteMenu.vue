<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { House } from '@lucide/vue'
import BoardIcon from '@/components/board/BoardIcon.vue'
import MenuTip from '@/components/menu/MenuTip.vue'
import { useBoardStore } from '@/stores/board'

// mini: 줄인 사이드바라 아이콘만 그린다
defineProps<{ mini?: boolean }>()

const route = useRoute()
const boardStore = useBoardStore()

const isHome = computed(() => route.name === 'home')
const activeBoardId = computed(() => (route.name === 'board' ? Number(route.params.boardId) : null))

const LINK =
  'relative flex min-h-10 items-center gap-3 rounded-xl px-3 py-1.5 text-[15px] text-fg max-lg:min-h-[52px] max-lg:text-base transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset'
const linkState = (active: boolean) => (active ? 'bg-surface-2 font-semibold' : 'font-medium hover:bg-surface-2')
const iconState = (active: boolean) => (active ? 'text-accent' : 'text-fg-2')
</script>

<template>
  <nav aria-label="홈과 게시판" class="flex flex-col gap-0.5">
    <RouterLink to="/" :aria-current="isHome ? 'page' : undefined" :class="[LINK, linkState(isHome)]">
      <House :size="19" :stroke-width="1.75" class="shrink-0" :class="iconState(isHome)" aria-hidden="true" />
      <MenuTip v-if="mini" label="홈" />
      <template v-else>홈</template>
    </RouterLink>
    <hr v-if="mini" class="mx-2 my-2.5 border-line" />
    <p v-else-if="boardStore.boards.length > 0" class="px-3 pt-5 pb-1.5 text-[13px] font-medium text-muted">게시판</p>
    <RouterLink
      v-for="board in boardStore.boards"
      :key="board.id"
      :to="{ name: 'board', params: { boardId: board.id } }"
      :aria-current="activeBoardId === board.id ? 'page' : undefined"
      :class="[LINK, linkState(activeBoardId === board.id)]"
    >
      <BoardIcon :icon="board.icon" :size="19" :class="iconState(activeBoardId === board.id)" />
      <MenuTip v-if="mini" :label="board.name" />
      <span v-else class="min-w-0 wrap-anywhere">{{ board.name }}</span>
    </RouterLink>
  </nav>
</template>
