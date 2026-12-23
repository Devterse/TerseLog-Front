<script setup lang="ts">
import { Pencil, Trash2 } from 'lucide-vue-next'
import IconButton from '@/components/base/IconButton.vue'
import CommentForm from '@/components/comment/CommentForm.vue'
import { useAuthStore } from '@/stores/auth'
import type { CommentResponse } from '@/types/api'
import { avatarInitial } from '@/utils/avatar'
import { formatRelativeTime } from '@/utils/date'

// 댓글·답글 한 건: 왼쪽 아바타 + 오른쪽(작성자·시간·수정/삭제, 본문 또는 수정 폼, default slot).
// default slot은 본문 아래(같은 들여쓰기)에 답글 버튼·답글 목록 등을 넣는 자리다.
defineProps<{
  comment: CommentResponse
  reply?: boolean
  editing: boolean
  editSubmitting: boolean
}>()

const emit = defineEmits<{
  edit: []
  cancelEdit: []
  save: []
  delete: []
}>()

const draft = defineModel<string>('draft', { required: true })

const auth = useAuthStore()
</script>

<template>
  <div class="flex" :class="reply ? 'gap-2.5' : 'gap-3'">
    <span
      v-if="!comment.deleted"
      class="inline-flex shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 font-semibold text-fg"
      :class="reply ? 'size-6 text-[11px]' : 'size-7 text-xs'"
      aria-hidden="true"
    >
      {{ avatarInitial(comment.user?.nickname) }}
    </span>
    <span
      v-else
      class="shrink-0 rounded-full border border-dashed border-line-strong"
      :class="reply ? 'size-6' : 'size-7'"
      aria-hidden="true"
    />

    <div class="min-w-0 flex-1">
      <div class="flex items-center justify-between gap-3" :class="reply ? 'min-h-6' : 'min-h-7'">
        <div class="flex min-w-0 flex-wrap items-baseline gap-x-1.5" :class="reply ? 'text-[13px]' : 'text-sm'">
          <span class="break-all" :class="comment.deleted ? 'text-subtle' : 'font-medium text-fg'">
            {{ comment.deleted ? '삭제된 댓글' : comment.user?.nickname ?? '탈퇴한 회원' }}
          </span>
          <span class="font-mono text-xs text-subtle">· {{ formatRelativeTime(comment.createAt) }}</span>
          <span
            v-if="!reply && !comment.deleted && comment.updateAt && comment.updateAt !== comment.createAt"
            class="font-mono text-xs text-subtle"
          >
            (수정됨)
          </span>
        </div>

        <div v-if="!comment.deleted && auth.canManageResource(comment.user?.id)" class="flex shrink-0 items-center">
          <IconButton size="sm" :label="reply ? '답글 수정' : '댓글 수정'" @click="emit('edit')">
            <Pencil :size="13" />
          </IconButton>
          <IconButton size="sm" tone="danger" :label="reply ? '답글 삭제' : '댓글 삭제'" @click="emit('delete')">
            <Trash2 :size="13" />
          </IconButton>
        </div>
      </div>

      <CommentForm
        v-if="editing"
        v-model="draft"
        class="mt-2"
        :variant="reply ? 'reply-edit' : 'edit'"
        :submitting="editSubmitting"
        submit-label="저장"
        submitting-label="저장 중..."
        @cancel="emit('cancelEdit')"
        @submit="emit('save')"
      />

      <!-- 본문 (XSS 방지: 텍스트 보간만 사용) -->
      <p
        v-else
        class="mt-1 whitespace-pre-wrap break-words"
        :class="[
          reply ? 'text-sm leading-relaxed' : 'text-[15px] leading-[1.65]',
          comment.deleted ? 'italic text-subtle' : 'text-fg-2',
        ]"
      >
        {{ comment.content }}
      </p>

      <slot />
    </div>
  </div>
</template>
