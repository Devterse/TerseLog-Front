<script setup lang="ts">
import PaginationBar from '@/components/PaginationBar.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import ErrorState from '@/components/base/ErrorState.vue'
import LoadingState from '@/components/base/LoadingState.vue'
import CommentComposer from '@/components/comment/CommentComposer.vue'
import CommentForm from '@/components/comment/CommentForm.vue'
import CommentItem from '@/components/comment/CommentItem.vue'
import { useComments } from '@/composables/useComments'
import { useAuthStore } from '@/stores/auth'

const props = defineProps<{
  postId: number
  commentCount: number
}>()

const emit = defineEmits<{
  updated: []
}>()

const auth = useAuthStore()

const {
  loading,
  loadError,
  pageData,
  newComment,
  submitting,
  repliesMap,
  replyTargetId,
  replyContent,
  replySubmitting,
  editingId,
  editContent,
  editSubmitting,
  loadComments,
  loadReplies,
  toggleReplies,
  submitNewComment,
  openReplyForm,
  submitReply,
  startEdit,
  cancelEdit,
  submitEdit,
  deleteComment,
} = useComments(
  () => props.postId,
  () => emit('updated'),
)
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

    <ErrorState v-else-if="loadError" :message="loadError" title="댓글을 불러오지 못했습니다">
      <template #action>
        <BaseButton variant="secondary" size="sm" @click="loadComments()">다시 시도</BaseButton>
      </template>
    </ErrorState>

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

              <div
                v-else-if="repliesMap[comment.id].error"
                role="alert"
                class="flex flex-wrap items-center gap-2 text-[13px] text-danger"
              >
                {{ repliesMap[comment.id].error }}
                <BaseButton variant="secondary" size="xs" @click="loadReplies(comment.id)">다시 시도</BaseButton>
              </div>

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
