<script setup lang="ts">
import AccountMenu from '@/components/menu/AccountMenu.vue'
import AppLogo from '@/components/menu/AppLogo.vue'
import BoardMenu from '@/components/menu/BoardMenu.vue'
import { useBoardStore } from '@/stores/board'

const boardStore = useBoardStore()
</script>

<template>
  <!-- 넓은 화면의 메뉴. 좁은 화면은 MobileMenu가 대신한다 -->
  <aside
    aria-label="메뉴"
    class="sticky top-5 my-5 ml-5 hidden h-[calc(100dvh-2.5rem)] w-[280px] shrink-0 flex-col rounded-[28px] border border-line bg-surface px-3 pt-6 pb-3.5 lg:flex"
  >
    <div class="px-3 pb-6"><AppLogo /></div>
    <div class="thin-scroll min-h-0 flex-1 overflow-y-auto">
      <template v-if="boardStore.boards.length > 0">
        <p class="px-4 pb-2 text-sm font-semibold text-muted" aria-hidden="true">게시판</p>
        <BoardMenu />
      </template>
    </div>
    <AccountMenu class="mt-3" />
  </aside>
</template>
