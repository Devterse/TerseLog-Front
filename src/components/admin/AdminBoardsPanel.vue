<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { boardApi } from '@/api/board'
import BoardFormModal from '@/components/admin/BoardFormModal.vue'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import LoadingState from '@/components/base/LoadingState.vue'
import BoardIcon from '@/components/board/BoardIcon.vue'
import { useBoardStore } from '@/stores/board'
import { useToastStore } from '@/stores/toast'
import type { BoardResponse } from '@/types/api'
import { getErrorMessage } from '@/utils/error'

const boardStore = useBoardStore()
const toast = useToastStore()

const modalOpen = ref(false)
const editingBoard = ref<BoardResponse | null>(null)

function openModal(board: BoardResponse | null) {
  editingBoard.value = board
  modalOpen.value = true
}

// 실패는 boardStore.error로 화면에 표시된다
function loadBoards() {
  return boardStore.fetchBoards(true).catch(() => {})
}

async function deleteBoard(board: BoardResponse) {
  if (!window.confirm(`"${board.name}" 게시판을 삭제할까요? 게시글이 있으면 삭제할 수 없습니다.`)) {
    return
  }
  try {
    await boardApi.remove(board.id)
    toast.success('게시판이 삭제되었습니다.')
    await loadBoards()
  } catch (e) {
    toast.error(getErrorMessage(e, '게시판 삭제에 실패했습니다.'))
  }
}

onMounted(loadBoards)
</script>

<template>
  <section aria-label="게시판 목록">
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 class="text-xl font-bold tracking-[-0.02em] text-fg">게시판 관리</h2>
      <BaseButton size="xl" @click="openModal(null)">새 게시판</BaseButton>
    </div>

    <!-- 이전에 받은 목록이 있으면 오류 안내 아래에 그대로 보여준다 -->
    <div v-if="boardStore.error" class="mb-4 flex flex-col items-start gap-3">
      <AlertBox class="w-full">{{ boardStore.error }}</AlertBox>
      <BaseButton variant="secondary" size="sm" @click="loadBoards">다시 시도</BaseButton>
    </div>

    <BaseCard v-if="boardStore.loaded || !boardStore.error" padding="none">
      <LoadingState v-if="!boardStore.loaded" message="게시판 목록을 불러오는 중..." padding="lg" />

      <p v-else-if="boardStore.boards.length === 0" class="px-6 py-14 text-center text-sm text-muted">
        등록된 게시판이 없습니다. 새 게시판을 추가해 보세요.
      </p>

      <ul v-else class="py-2.5">
        <li v-for="board in boardStore.boards" :key="board.id" class="flex items-center gap-3 py-2 pr-2 pl-4 sm:gap-4 sm:pr-4 sm:pl-6">
          <BoardIcon :icon="board.icon" class="text-fg-2" />
          <div class="min-w-0 flex-1 wrap-anywhere">
            <p class="font-semibold text-fg">{{ board.name }}</p>
            <p class="mt-0.5 text-[13.5px] text-muted">
              {{ board.description }}<template v-if="board.writePermission === 'ADMIN'"> · 관리자만 글쓰기</template>
            </p>
          </div>
          <span class="flex shrink-0 items-center">
            <BaseButton variant="ghost" :aria-label="`${board.name} 수정`" @click="openModal(board)">수정</BaseButton>
            <BaseButton variant="danger-ghost" :aria-label="`${board.name} 삭제`" @click="deleteBoard(board)">삭제</BaseButton>
          </span>
        </li>
      </ul>
    </BaseCard>

    <BoardFormModal :open="modalOpen" :board="editingBoard" @close="modalOpen = false" />
  </section>
</template>
