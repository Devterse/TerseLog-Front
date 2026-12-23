<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { commentApi } from '@/api/comment'
import PaginationBar from '@/components/PaginationBar.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import LoadingState from '@/components/base/LoadingState.vue'
import CommentComposer from '@/components/comment/CommentComposer.vue'
import CommentForm from '@/components/comment/CommentForm.vue'
import CommentItem from '@/components/comment/CommentItem.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import type { CommentResponse, PageResponse } from '@/types/api'
import { getErrorMessage } from '@/utils/error'
import { LIMITS } from '@/utils/validation'

const props = defineProps<{
  postId: number
  commentCount: number
}>()

const emit = defineEmits<{
  updated: []
}>()

const auth = useAuthStore()
const toast = useToastStore()

const loading = ref(false)
const pageData = ref<PageResponse<CommentResponse> | null>(null)
const currentPage = ref(1)

const newComment = ref('')
const submitting = ref(false)

interface ReplyState {
  open: boolean
  loading: boolean
  page: number
  data: PageResponse<CommentResponse> | null
}
const repliesMap = reactive<Record<number, ReplyState>>({})

const replyTargetId = ref<number | null>(null)
const replyContent = ref('')
const replySubmitting = ref(false)

const editingId = ref<number | null>(null)
const editContent = ref('')
const editSubmitting = ref(false)

// 늦게 도착한 이전 조회 응답은 무시한다(댓글은 전체, 답글은 parentId별로 마지막 호출만 반영)
let commentsCallId = 0
const replyCallIds: Record<number, number> = {}

// 통과하면 true. 실패 문구는 토스트로 보여준다.
function validateContent(content: string, label: '댓글' | '답글', emptyMessage = `${label} 내용을 입력해주세요.`) {
  if (!content) {
    toast.error(emptyMessage)
    return false
  }
  if (content.length > LIMITS.COMMENT_CONTENT_MAX) {
    toast.error(`${label}은 ${LIMITS.COMMENT_CONTENT_MAX}자 이하로 입력해주세요.`)
    return false
  }
  return true
}

async function loadComments(page = currentPage.value) {
  const callId = ++commentsCallId
  loading.value = true
  try {
    const res = await commentApi.getParentComments(props.postId, { page, size: 20 })
    if (callId !== commentsCallId) return
    pageData.value = res.data
    currentPage.value = res.data.page
  } catch (err) {
    if (callId !== commentsCallId) return
    toast.error(getErrorMessage(err, '댓글을 불러오지 못했습니다.'))
  } finally {
    if (callId === commentsCallId) loading.value = false
  }
}

function ensureReplyState(parentId: number): ReplyState {
  if (!repliesMap[parentId]) {
    repliesMap[parentId] = { open: false, loading: false, page: 1, data: null }
  }
  return repliesMap[parentId]
}

async function loadReplies(parentId: number, page = 1) {
  const callId = (replyCallIds[parentId] ?? 0) + 1
  replyCallIds[parentId] = callId
  const state = ensureReplyState(parentId)
  state.open = true
  state.loading = true
  try {
    const res = await commentApi.getReplies(props.postId, parentId, { page, size: 20 })
    if (callId !== replyCallIds[parentId]) return
    state.data = res.data
    state.page = res.data.page
  } catch (err) {
    if (callId !== replyCallIds[parentId]) return
    toast.error(getErrorMessage(err, '답글을 불러오지 못했습니다.'))
  } finally {
    if (callId === replyCallIds[parentId]) state.loading = false
  }
}

function toggleReplies(parentId: number) {
  const state = ensureReplyState(parentId)
  if (state.open) {
    state.open = false
  } else {
    loadReplies(parentId, 1)
  }
}

async function submitNewComment() {
  const content = newComment.value.trim()
  if (!validateContent(content, '댓글')) return
  submitting.value = true
  try {
    await commentApi.create(props.postId, { content })
    newComment.value = ''
    toast.success('댓글이 등록되었습니다.')
    await loadComments(1)
    emit('updated')
  } catch (err) {
    toast.error(getErrorMessage(err, '댓글 등록에 실패했습니다.'))
  } finally {
    submitting.value = false
  }
}

function openReplyForm(parentId: number) {
  replyTargetId.value = replyTargetId.value === parentId ? null : parentId
  replyContent.value = ''
}

async function submitReply(parentId: number) {
  const content = replyContent.value.trim()
  if (!validateContent(content, '답글')) return
  replySubmitting.value = true
  try {
    await commentApi.create(props.postId, { content, parentId })
    replyContent.value = ''
    replyTargetId.value = null
    toast.success('답글이 등록되었습니다.')
    await loadComments(currentPage.value)
    await loadReplies(parentId, 1)
    emit('updated')
  } catch (err) {
    toast.error(getErrorMessage(err, '답글 등록에 실패했습니다.'))
  } finally {
    replySubmitting.value = false
  }
}

function startEdit(comment: CommentResponse) {
  editingId.value = comment.id
  editContent.value = comment.content
}

function cancelEdit() {
  editingId.value = null
  editContent.value = ''
}

async function submitEdit(comment: CommentResponse, parentIdForReload?: number) {
  const content = editContent.value.trim()
  if (!validateContent(content, '댓글', '내용을 입력해주세요.')) return
  editSubmitting.value = true
  try {
    await commentApi.update(props.postId, comment.id, { content })
    cancelEdit()
    toast.success('댓글이 수정되었습니다.')
    if (parentIdForReload) {
      await loadReplies(parentIdForReload, repliesMap[parentIdForReload]?.page || 1)
    } else {
      await loadComments(currentPage.value)
    }
  } catch (err) {
    toast.error(getErrorMessage(err, '댓글 수정에 실패했습니다.'))
  } finally {
    editSubmitting.value = false
  }
}

async function deleteComment(comment: CommentResponse, parentIdForReload?: number) {
  if (!window.confirm('이 댓글을 삭제할까요?')) return
  try {
    await commentApi.remove(props.postId, comment.id)
    toast.success('댓글이 삭제되었습니다.')
    await loadComments(currentPage.value)
    if (parentIdForReload && repliesMap[parentIdForReload]?.open) {
      await loadReplies(parentIdForReload, 1)
    }
    emit('updated')
  } catch (err) {
    toast.error(getErrorMessage(err, '댓글 삭제에 실패했습니다.'))
  }
}

watch(
  () => props.postId,
  () => {
    currentPage.value = 1
    Object.keys(repliesMap).forEach((k) => delete repliesMap[Number(k)])
    loadComments(1)
  },
)

onMounted(() => {
  loadComments(1)
})
</script>

<template>
  <section class="mt-16 sm:mt-18" aria-labelledby="comments-heading">
    <h2 id="comments-heading" class="mb-4 text-base font-semibold tracking-tight text-fg">
      댓글 <span class="ml-0.5 font-mono text-sm font-medium text-subtle tabular-nums">{{ commentCount }}</span>
    </h2>

    <CommentComposer
      v-if="auth.isAuthenticated"
      v-model="newComment"
      :submitting="submitting"
      @submit="submitNewComment"
    />

    <div
      v-else
      class="mb-6 flex items-center justify-between gap-4 rounded-xl border border-line bg-surface py-2 pr-2 pl-4 text-sm text-muted"
    >
      <span>댓글을 작성하려면 로그인이 필요합니다.</span>
      <BaseButton :to="{ name: 'login', query: { redirect: `/posts/${postId}` } }" variant="secondary" size="sm">
        로그인
      </BaseButton>
    </div>

    <!-- 댓글 목록 -->
    <LoadingState v-if="loading && !pageData" message="댓글을 불러오는 중..." />

    <EmptyState
      v-else-if="pageData && pageData.content.length === 0"
      size="sm"
      message="아직 등록된 댓글이 없습니다. 첫 댓글을 남겨보세요."
    />

    <div v-else-if="pageData">
      <ul class="flex flex-col gap-[22px]">
        <li v-for="comment in pageData.content" :key="comment.id">
          <CommentItem
            v-model:draft="editContent"
            :comment="comment"
            :editing="editingId === comment.id"
            :edit-submitting="editSubmitting"
            @edit="startEdit(comment)"
            @cancel-edit="cancelEdit"
            @save="submitEdit(comment)"
            @delete="deleteComment(comment)"
          >
            <div
              v-if="comment.replyCount > 0 || (!comment.deleted && auth.isAuthenticated)"
              class="mt-1.5 flex items-center gap-4 text-[13px]"
            >
              <button
                v-if="comment.replyCount > 0"
                type="button"
                class="cursor-pointer rounded text-muted transition-colors outline-none hover:text-fg focus-visible:ring-2 focus-visible:ring-accent"
                :aria-expanded="repliesMap[comment.id]?.open ?? false"
                @click="toggleReplies(comment.id)"
              >
                {{ repliesMap[comment.id]?.open ? '답글 숨기기' : `답글 ${comment.replyCount}개` }}
              </button>

              <button
                v-if="!comment.deleted && auth.isAuthenticated"
                type="button"
                class="cursor-pointer rounded text-muted transition-colors outline-none hover:text-fg focus-visible:ring-2 focus-visible:ring-accent"
                :aria-expanded="replyTargetId === comment.id"
                @click="openReplyForm(comment.id)"
              >
                답글 달기
              </button>
            </div>

            <CommentForm
              v-if="replyTargetId === comment.id"
              v-model="replyContent"
              class="mt-3 border-l border-line pl-4"
              variant="reply"
              placeholder="답글을 입력하세요..."
              :submitting="replySubmitting"
              submit-label="답글 등록"
              submitting-label="등록 중..."
              @cancel="replyTargetId = null"
              @submit="submitReply(comment.id)"
            />

            <!-- 대댓글 목록: 들여쓰기 + 왼쪽 line -->
            <div v-if="repliesMap[comment.id]?.open" class="mt-4 border-l border-line pl-4 sm:pl-5">
              <p
                v-if="repliesMap[comment.id].loading"
                role="status"
                class="py-1 font-mono text-xs text-subtle"
              >
                답글을 불러오는 중...
              </p>

              <template v-else-if="repliesMap[comment.id].data">
                <ul class="flex flex-col gap-4">
                  <li v-for="reply in repliesMap[comment.id].data!.content" :key="reply.id">
                    <CommentItem
                      v-model:draft="editContent"
                      reply
                      :comment="reply"
                      :editing="editingId === reply.id"
                      :edit-submitting="editSubmitting"
                      @edit="startEdit(reply)"
                      @cancel-edit="cancelEdit"
                      @save="submitEdit(reply, comment.id)"
                      @delete="deleteComment(reply, comment.id)"
                    />
                  </li>
                </ul>

                <PaginationBar
                  v-if="repliesMap[comment.id].data!.totalPages > 1"
                  :page="repliesMap[comment.id].data!.page"
                  :total-pages="repliesMap[comment.id].data!.totalPages"
                  @change="(p) => loadReplies(comment.id, p)"
                />
              </template>
            </div>
          </CommentItem>
        </li>
      </ul>

      <PaginationBar
        :page="pageData.page"
        :total-pages="pageData.totalPages"
        @change="loadComments"
      />
    </div>
  </section>
</template>
