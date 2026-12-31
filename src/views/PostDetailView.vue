<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { Lock, Pencil, Trash2 } from '@lucide/vue'
import { postApi } from '@/api/post'
import CommentSection from '@/components/CommentSection.vue'
import MarkdownBody from '@/components/MarkdownBody.vue'
import BaseAvatar from '@/components/base/BaseAvatar.vue'
import BaseBadge from '@/components/base/BaseBadge.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import ErrorState from '@/components/base/ErrorState.vue'
import LoadingState from '@/components/base/LoadingState.vue'
import PostNav from '@/components/post/PostNav.vue'
import PostToc from '@/components/post/PostToc.vue'
import { useReadProgress } from '@/composables/useReadProgress'
import { useRequest } from '@/composables/useRequest'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { formatDateTime } from '@/utils/date'
import { getErrorMessage } from '@/utils/error'
import { latestCall } from '@/utils/latestCall'
import { extractHeadings } from '@/utils/markdown'
import { setPageTitle } from '@/utils/pageTitle'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const toast = useToastStore()

const {
  data: post,
  loading,
  error,
  execute,
} = useRequest((id: number) => postApi.get(id).then((res) => res.data), {
  fallbackError: '게시글을 불러오지 못했습니다.',
})
const deleting = ref(false)
const readProgress = useReadProgress()

const postId = computed(() => Number(route.params.postId))
const canManage = computed(() => auth.canManageResource(post.value?.user.id))
const headings = computed(() => (post.value ? extractHeadings(post.value.content) : []))

async function fetchPost() {
  if (!Number.isInteger(postId.value) || postId.value <= 0) {
    error.value = '올바르지 않은 게시글 주소입니다.'
    return
  }
  const result = await execute(postId.value)
  if (result) setPageTitle(result.title)
}

// 댓글 변경 후 댓글 수 등을 조용히 갱신한다. 실패하거나 그 사이 다른 글로 이동했으면 보고 있던 화면을 그대로 둔다
const nextRefresh = latestCall()
async function refreshPost() {
  const isLatest = nextRefresh()
  const id = postId.value
  try {
    const res = await postApi.get(id)
    if (isLatest() && postId.value === id) post.value = res.data
  } catch {
    // 댓글 작업 자체는 성공했으므로 오류를 띄우지 않는다
  }
}

async function handleDelete() {
  if (!post.value) return
  if (!window.confirm('이 게시글을 삭제할까요? 연결된 댓글도 함께 삭제됩니다.')) return

  deleting.value = true
  const boardId = post.value.board.id
  try {
    await postApi.remove(post.value.id)
    toast.success('게시글이 삭제되었습니다.')
    router.replace({ name: 'board', params: { boardId } })
  } catch (err) {
    toast.error(getErrorMessage(err, '게시글 삭제에 실패했습니다.'))
  } finally {
    deleting.value = false
  }
}

// 첫 렌더 전에 요청을 시작해 스켈레톤부터 보인다
watch(postId, () => fetchPost(), { immediate: true })
</script>

<template>
  <!-- 읽기 진행선: 헤더 위에 겹치는 페이지 상단 1px 선 -->
  <div class="pointer-events-none fixed inset-x-0 top-0 z-50 h-px" aria-hidden="true">
    <div
      class="h-full origin-left bg-accent transition-transform duration-75"
      :style="{ transform: `scaleX(${readProgress / 100})` }"
    />
  </div>

  <!-- 목차가 있으면 오른쪽에 목차 자리(280px)를 둔다 -->
  <div
    class="mx-auto max-w-[680px] px-4 pt-14 pb-28 sm:px-6 sm:pt-[72px]"
    :class="headings.length > 1 && 'xl:max-w-[936px] xl:pr-[280px]'"
  >
    <LoadingState v-if="loading" message="게시글을 불러오는 중..." padding="lg" />

    <ErrorState v-else-if="error" :message="error" title="게시글을 표시할 수 없습니다" size="lg">
      <template #action>
        <BaseButton to="/" size="sm">목록으로 돌아가기</BaseButton>
      </template>
    </ErrorState>

    <article v-else-if="post">
      <header>
        <div class="flex flex-wrap items-center gap-2 font-mono text-xs text-muted">
          <RouterLink
            :to="{ name: 'board', params: { boardId: post.board.id } }"
            class="group rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <BaseBadge size="sm" class="font-sans transition-colors group-hover:bg-surface-2">
              {{ post.board.name }}
            </BaseBadge>
          </RouterLink>
          <BaseBadge v-if="post.visibility === 'PRIVATE'" size="sm" variant="accent" class="gap-1 font-sans">
            <Lock :size="11" aria-hidden="true" /> 나만 보기
          </BaseBadge>
          <time :datetime="post.createAt">{{ formatDateTime(post.createAt) }}</time>
          <template v-if="post.updateAt && post.updateAt !== post.createAt">
            <span aria-hidden="true">·</span><span>수정됨</span>
          </template>
          <span aria-hidden="true">·</span>
          <span>조회 {{ post.viewCnt.toLocaleString() }}</span>
        </div>

        <h1
          class="text-gradient mt-[22px] pb-1 text-[clamp(32px,4.2vw,52px)] leading-[1.12] font-semibold tracking-[-0.045em] break-words"
        >
          {{ post.title }}
        </h1>

        <div class="mt-7 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-8">
          <span class="flex min-w-0 items-center gap-2.5 text-sm">
            <BaseAvatar :name="post.user.nickname" size="lg" />
            <span class="truncate font-medium text-fg">{{ post.user.nickname }}</span>
          </span>

          <div v-if="canManage" class="flex items-center gap-1.5">
            <BaseButton
              :to="{ name: 'post-edit', params: { postId: post.id } }"
              variant="secondary"
              size="sm"
            >
              <Pencil :size="13" aria-hidden="true" /> 수정
            </BaseButton>
            <BaseButton
              variant="danger-outline"
              size="sm"
              :loading="deleting"
              @click="handleDelete"
            >
              <Trash2 :size="13" aria-hidden="true" /> {{ deleting ? '삭제 중...' : '삭제' }}
            </BaseButton>
          </div>
        </div>
      </header>

      <div class="relative mt-10">
        <!-- 제목이 하나뿐이면 목차가 필요 없다. 글을 다시 읽어 제목이 바뀌면 새로 만든다 -->
        <PostToc v-if="headings.length > 1" :key="JSON.stringify(headings)" :headings="headings" />
        <MarkdownBody :source="post.content" />
      </div>

      <PostNav :post-id="post.id" />

      <CommentSection
        :post-id="post.id"
        :comment-count="post.commentCnt"
        @updated="refreshPost"
      />
    </article>
  </div>
</template>
