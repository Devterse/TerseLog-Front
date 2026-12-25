<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { boardApi } from '@/api/board'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import { useSubmit } from '@/composables/useSubmit'
import { useBoardStore } from '@/stores/board'
import { useToastStore } from '@/stores/toast'
import type { BoardResponse, BoardWritePermission } from '@/types/api'
import { LIMITS } from '@/utils/validation'

// board가 null이면 새 게시판 등록, 있으면 수정
const props = defineProps<{ open: boolean; board: BoardResponse | null }>()
const emit = defineEmits<{ close: [] }>()

const boardStore = useBoardStore()
const toast = useToastStore()

const form = reactive({
  name: '',
  description: '',
  writePermission: 'USER' as BoardWritePermission,
})

const { submitting, error, submit, clearErrors } = useSubmit(
  async () => {
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      writePermission: form.writePermission,
    }
    if (props.board) {
      await boardApi.update(props.board.id, payload)
      toast.success('게시판이 수정되었습니다.')
    } else {
      await boardApi.create(payload)
      toast.success('게시판이 등록되었습니다.')
    }
    emit('close')
    // 저장은 끝났다. 목록 갱신 실패는 boardStore.error로 목록 화면에 표시된다
    await boardStore.fetchBoards(true).catch(() => {})
  },
  { fallbackError: '게시판 저장에 실패했습니다.' },
)

const title = computed(() => (props.board ? '게시판 수정' : '새 게시판 추가'))

watch(
  () => props.open,
  (open) => {
    if (!open) return
    form.name = props.board?.name ?? ''
    form.description = props.board?.description ?? ''
    form.writePermission = props.board?.writePermission ?? 'USER'
    clearErrors()
  },
)

async function handleSave() {
  clearErrors()
  if (!form.name.trim() || !form.description.trim()) {
    error.value = '게시판 이름과 설명을 모두 입력해주세요.'
    return
  }
  await submit()
}
</script>

<template>
  <BaseModal :open="open" :title="title" :closable="!submitting" @close="emit('close')">
    <AlertBox v-if="error" size="sm" class="mb-4">{{ error }}</AlertBox>

    <form class="space-y-4" @submit.prevent="handleSave">
      <BaseInput
        id="board-name"
        v-model="form.name"
        label="게시판 이름"
        size="md"
        :maxlength="LIMITS.BOARD_NAME_MAX"
        placeholder="예: 개발 노트, 공지사항"
      />
      <BaseInput
        id="board-desc"
        v-model="form.description"
        label="설명"
        size="md"
        :maxlength="LIMITS.BOARD_DESC_MAX"
        placeholder="게시판에 대한 간단한 설명"
      />

      <BaseSelect id="board-perm" v-model="form.writePermission" label="글쓰기 권한">
        <option value="USER">로그인 회원 누구나 (USER)</option>
        <option value="ADMIN">관리자 전용 (ADMIN)</option>
      </BaseSelect>

      <div class="flex justify-end gap-2 pt-2">
        <BaseButton variant="ghost" size="sm" :disabled="submitting" @click="emit('close')">
          취소
        </BaseButton>
        <BaseButton type="submit" size="sm" :loading="submitting">
          {{ submitting ? '저장 중...' : '저장' }}
        </BaseButton>
      </div>
    </form>
  </BaseModal>
</template>
