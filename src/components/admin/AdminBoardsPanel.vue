<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { FolderPlus, Lock } from 'lucide-vue-next'
import { boardApi } from '@/api/board'
import BoardFormModal from '@/components/admin/BoardFormModal.vue'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseBadge from '@/components/base/BaseBadge.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import LoadingState from '@/components/base/LoadingState.vue'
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
  <BaseCard as="section" padding="none" class="overflow-hidden" aria-label="게시판 목록">
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-[18px] py-3.5">
      <h2 class="text-sm font-medium text-fg">
        게시판
        <span v-if="boardStore.loaded" class="font-mono text-subtle">{{ boardStore.boards.length }}</span>
      </h2>
      <BaseButton size="sm" @click="openModal(null)">
        <FolderPlus :size="14" aria-hidden="true" /> 새 게시판 추가
      </BaseButton>
    </div>

    <!-- 이전에 받은 목록이 있으면 오류 안내 아래에 그대로 보여준다 -->
    <div v-if="boardStore.error" class="flex flex-col items-start gap-3 p-[18px]">
      <AlertBox class="w-full">{{ boardStore.error }}</AlertBox>
      <BaseButton variant="secondary" size="sm" @click="loadBoards">다시 시도</BaseButton>
    </div>

    <LoadingState
      v-if="!boardStore.loaded && !boardStore.error"
      message="게시판 목록을 불러오는 중..."
      padding="lg"
    />

    <p v-else-if="boardStore.loaded && boardStore.boards.length === 0" class="px-6 py-14 text-center text-sm text-muted">
      등록된 게시판이 없습니다. 새 게시판을 추가해 보세요.
    </p>

    <div v-else-if="boardStore.loaded" class="overflow-x-auto">
      <table class="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead>
          <tr class="text-xs text-subtle">
            <th scope="col" class="px-[18px] py-2.5 font-medium">게시판</th>
            <th scope="col" class="px-[18px] py-2.5 font-medium">설명</th>
            <th scope="col" class="px-[18px] py-2.5 font-medium">글쓰기 권한</th>
            <th scope="col" class="px-[18px] py-2.5 text-right font-medium">작업</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="board in boardStore.boards"
            :key="board.id"
            class="border-t border-line transition-colors hover:bg-surface"
          >
            <td class="px-[18px] py-3.5">
              <span class="flex flex-col">
                <span class="font-medium text-fg">{{ board.name }}</span>
                <span class="font-mono text-xs text-subtle">#{{ board.id }}</span>
              </span>
            </td>
            <td class="px-[18px] py-3.5 text-fg-2">{{ board.description }}</td>
            <td class="px-[18px] py-3.5">
              <BaseBadge :variant="board.writePermission === 'ADMIN' ? 'warning' : 'default'">
                <Lock v-if="board.writePermission === 'ADMIN'" :size="10" aria-hidden="true" />
                {{ board.writePermission === 'ADMIN' ? 'ADMIN 전용' : '로그인 회원' }}
              </BaseBadge>
            </td>
            <td class="whitespace-nowrap px-[18px] py-3.5 text-right">
              <span class="inline-flex items-center gap-1">
                <BaseButton variant="secondary" size="xs" @click="openModal(board)">수정</BaseButton>
                <BaseButton variant="danger-ghost" size="xs" @click="deleteBoard(board)">삭제</BaseButton>
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <BoardFormModal :open="modalOpen" :board="editingBoard" @close="modalOpen = false" />
  </BaseCard>
</template>
