<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { Pencil, Trash2 } from 'lucide-vue-next'
import { postApi } from '@/api/post'
import CommentSection from '@/components/CommentSection.vue'
import BaseBadge from '@/components/base/BaseBadge.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import ErrorState from '@/components/base/ErrorState.vue'
import LoadingState from '@/components/base/LoadingState.vue'
import { useRequest } from '@/composables/useRequest'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { avatarInitial } from '@/utils/avatar'
import { formatDateTime } from '@/utils/date'
import { getErrorMessage } from '@/utils/error'
import { renderSafeMarkdown } from '@/utils/markdown'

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
// 조용히 다시 불러오는 중(댓글 변경 후)에는 스켈레톤을 보이지 않는다
const silentRefresh = ref(false)
const deleting = ref(false)
const readProgress = ref(0)

const postId = computed(() => Number(route.params.postId))
const showSkeleton = computed(() => loading.value && !silentRefresh.value)
const canManage = computed(() => auth.canManageResource(post.value?.user.id))
const renderedBody = computed(() => (post.value ? renderSafeMarkdown(post.value.content) : ''))

function updateReadProgress() {
  const scrollTop = window.scrollY
  const docHeight = document.documentElement.scrollHeight - window.innerHeight
  if (docHeight <= 0) {
    readProgress.value = 0
    return
  }
  readProgress.value = Math.min(100, Math.max(0, (scrollTop / docHeight) * 100))
}

async function fetchPost(silent = false) {
  if (!Number.isInteger(postId.value) || postId.value <= 0) {
    error.value = '올바르지 않은 게시글 주소입니다.'
    return
  }
  silentRefresh.value = silent
  const result = await execute(postId.value)
  if (result) document.title = `${result.title} — TerseLog`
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

// 스크롤뿐 아니라 창 크기·문서 높이(이미지 로드, 댓글 펼침 등)가 바뀔 때도 다시 계산한다
let bodyObserver: ResizeObserver | null = null

onMounted(() => {
  window.addEventListener('scroll', updateReadProgress, { passive: true })
  window.addEventListener('resize', updateReadProgress, { passive: true })
  if (typeof ResizeObserver !== 'undefined') {
    bodyObserver = new ResizeObserver(() => updateReadProgress())
    bodyObserver.observe(document.body)
  }
  updateReadProgress()
})

onUnmounted(() => {
  window.removeEventListener('scroll', updateReadProgress)
  window.removeEventListener('resize', updateReadProgress)
  bodyObserver?.disconnect()
  bodyObserver = null
})
</script>

<template>
  <!-- 읽기 진행선: 헤더(W0 소유) 위에 겹치는 페이지 상단 1px 선 -->
  <div class="pointer-events-none fixed inset-x-0 top-0 z-50 h-px" aria-hidden="true">
    <div
      class="h-full origin-left bg-accent transition-transform duration-75"
      :style="{ transform: `scaleX(${readProgress / 100})` }"
    />
  </div>

  <div class="mx-auto max-w-[680px] px-4 pt-14 pb-28 sm:px-6 sm:pt-[72px]">
    <LoadingState v-if="showSkeleton" message="게시글을 불러오는 중..." padding="lg" />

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
            <span
              class="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 text-[13px] font-semibold text-fg"
              aria-hidden="true"
            >
              {{ avatarInitial(post.user.nickname) }}
            </span>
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

      <div class="prose mt-10 max-w-none" v-html="renderedBody" />

      <CommentSection
        :post-id="post.id"
        :comment-count="post.commentCnt"
        @updated="fetchPost(true)"
      />
    </article>
  </div>
</template>
