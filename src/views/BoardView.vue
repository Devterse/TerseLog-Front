<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { postApi } from '@/api/post'
import PaginationBar from '@/components/PaginationBar.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import ErrorState from '@/components/base/ErrorState.vue'
import LoadingState from '@/components/base/LoadingState.vue'
import BoardHero from '@/components/board/BoardHero.vue'
import PostListItem from '@/components/board/PostListItem.vue'
import PostListToolbar from '@/components/board/PostListToolbar.vue'
import { useBoardQuery } from '@/composables/useBoardQuery'
import { useRequest } from '@/composables/useRequest'
import { useAuthStore } from '@/stores/auth'
import { useBoardStore } from '@/stores/board'
import type { PostSearchParams, PostSummaryResponse } from '@/types/api'

const route = useRoute()
const auth = useAuthStore()
const boardStore = useBoardStore()

// 주소에 게시판 id가 없으면(홈) 첫 게시판. 게시판 목록이 오기 전에는 null
const activeBoardId = computed<number | null>(() => {
  const param = route.params.boardId
  if (typeof param === 'string' && /^\d+$/.test(param)) return Number(param)
  return boardStore.boards[0]?.id ?? null
})

const activeBoard = computed(() =>
  activeBoardId.value != null ? boardStore.getById(activeBoardId.value) ?? null : null,
)

const canWrite = computed(() => auth.canWriteToBoard(activeBoard.value))

const { searchType, searchInput, appliedSearch, sortType, page, syncFromQuery, pushQuery, submitSearch } =
  useBoardQuery(activeBoardId)

const {
  data: postsPage,
  loading: loadingPosts,
  error: postsError,
  execute: executeFetchPosts,
} = useRequest(
  (boardId: number, params: PostSearchParams) => postApi.getList(boardId, params).then((res) => res.data),
  { fallbackError: '게시글 목록을 불러오지 못했습니다.' },
)

function fetchPosts() {
  if (!activeBoardId.value) {
    postsPage.value = null
    return
  }
  executeFetchPosts(activeBoardId.value, {
    page: page.value,
    size: 10,
    sortType: sortType.value,
    searchType: appliedSearch.value.type || undefined,
    keyValue: appliedSearch.value.keyword || undefined,
  })
}

function clearSearch() {
  searchInput.value = ''
  searchType.value = ''
  pushQuery({ keyValue: '', searchType: '', page: 1 })
}

// 히어로 "최근 글" 배지용 최신 글. 추가 요청 없이, 최신순·1페이지·검색 없음으로 받은 목록의 첫 글을 기억한다
// (정렬·검색·페이지를 바꿔도 같은 게시판이면 유지, 게시판이 바뀌면 비운다)
const latestPost = ref<PostSummaryResponse | null>(null)
// 히어로의 "총 N개의 글"은 게시판 정보라 검색과 무관하게, 검색 없이 받은 응답의 총계만 기억한다
const boardTotal = ref<number | null>(null)
watch(activeBoardId, () => {
  latestPost.value = null
  boardTotal.value = null
})
watch(postsPage, (p) => {
  if (!p || route.query.keyValue) return
  const first = p.content[0] ?? null
  // 이전 게시판의 늦은 응답은 반영하지 않는다(글이 있으면 게시판 id로 확인)
  if (first && first.board.id !== activeBoardId.value) return
  boardTotal.value = p.totalElements
  if (sortType.value === 'RECENT' && page.value === 1) latestPost.value = first
})

// 없는 페이지 주소(?page=999, 글이 지워져 줄어든 페이지)면 남아 있는 마지막 페이지로 보낸다
const missingPage = computed(() => page.value > 1 && postsPage.value?.content.length === 0)
watch(postsPage, (p) => {
  if (!p || !missingPage.value || (route.name !== 'home' && route.name !== 'board')) return
  pushQuery({ page: Math.max(1, Math.min(p.totalPages, page.value - 1)) }, { replace: true })
})

function loadBoards(force = false) {
  // 실패는 boardStore.error로 화면에 표시된다
  boardStore.fetchBoards(force).catch(() => {})
}

onMounted(() => loadBoards())

// 글 목록 요청은 여기서만 보낸다. 홈(/)은 게시판 목록이 도착해 activeBoardId가 정해질 때 한 번,
// /boards/:id는 진입 즉시 한 번. 이후에는 게시판·쿼리가 바뀔 때마다 다시 불러온다
watch(
  [
    activeBoardId,
    () => route.query.page,
    () => route.query.sortType,
    () => route.query.searchType,
    () => route.query.keyValue,
  ],
  () => {
    // 다른 화면으로 떠날 때(라우트가 먼저 바뀜) 요청하지 않는다
    if (route.name !== 'home' && route.name !== 'board') return
    syncFromQuery()
    fetchPosts()
  },
  { immediate: true },
)
</script>

<template>
  <div>
    <template v-if="activeBoard">
      <BoardHero
        :board="activeBoard"
        :total-elements="boardTotal"
        :can-write="canWrite"
        :latest-post="latestPost"
      />

      <section aria-label="글 목록" class="mx-auto max-w-[760px] px-4 pb-24 sm:px-6">
        <PostListToolbar
          v-model:search-type="searchType"
          v-model:keyword="searchInput"
          :sort-type="sortType"
          @search="submitSearch"
          @clear="clearSearch"
          @sort="(s) => pushQuery({ sortType: s, page: 1 })"
        />

        <BaseCard v-if="loadingPosts || missingPage" padding="none">
          <LoadingState message="글 목록을 불러오는 중..." padding="lg" />
        </BaseCard>

        <ErrorState v-else-if="postsError" :message="postsError" title="글 목록을 불러오지 못했습니다">
          <template #action>
            <BaseButton variant="secondary" size="sm" @click="fetchPosts">다시 시도</BaseButton>
          </template>
        </ErrorState>

        <EmptyState
          v-else-if="postsPage && postsPage.content.length === 0"
          :title="route.query.keyValue ? '검색 결과가 없습니다' : '아직 게시글이 없습니다'"
          :message="
            route.query.keyValue
              ? '다른 검색어로 다시 찾아보세요.'
              : '이 게시판의 첫 번째 기록을 남겨보세요.'
          "
        >
          <template #action>
            <BaseButton
              v-if="canWrite && !route.query.keyValue"
              :to="{ name: 'post-create', params: { boardId: activeBoard.id } }"
              size="sm"
            >
              첫 글 작성하기
            </BaseButton>
          </template>
        </EmptyState>

        <template v-else-if="postsPage">
          <p v-if="route.query.keyValue" class="mb-3 font-mono text-xs text-muted" role="status">
            검색 결과 {{ postsPage.totalElements.toLocaleString() }}건
          </p>
          <BaseCard padding="none">
            <ol class="p-1.5">
              <PostListItem v-for="post in postsPage.content" :key="post.id" :post="post" />
            </ol>
          </BaseCard>

          <PaginationBar
            :page="postsPage.page"
            :total-pages="postsPage.totalPages"
            @change="(p) => pushQuery({ page: p })"
          />
        </template>
      </section>
    </template>

    <div v-else class="mx-auto max-w-[760px] px-4 pt-20 pb-24 sm:px-6 sm:pt-28">
      <LoadingState
        v-if="boardStore.loading || (!boardStore.loaded && !boardStore.error)"
        message="게시판을 불러오는 중..."
        padding="lg"
      />

      <ErrorState
        v-else-if="boardStore.error"
        :message="boardStore.error"
        title="게시판 목록을 불러오지 못했습니다"
        size="lg"
      >
        <template #action>
          <BaseButton variant="secondary" size="sm" @click="loadBoards(true)">다시 시도</BaseButton>
        </template>
      </ErrorState>

      <!-- 게시판은 있는데 주소의 id가 없는 경우(/boards/9999) -->
      <ErrorState
        v-else-if="boardStore.boards.length > 0"
        title="게시판을 찾을 수 없습니다"
        message="주소가 잘못되었거나 삭제된 게시판입니다."
        size="lg"
      >
        <template #action>
          <BaseButton to="/" size="sm">홈으로</BaseButton>
        </template>
      </ErrorState>

      <EmptyState
        v-else
        title="표시할 게시판이 없습니다"
        :message="
          auth.isAdmin
            ? '관리자 콘솔에서 첫 게시판을 만들어 보세요.'
            : '게시판을 준비하고 있습니다. 나중에 다시 찾아 주세요.'
        "
      >
        <template #action>
          <BaseButton v-if="auth.isAdmin" to="/admin" size="sm">관리자 콘솔로 이동</BaseButton>
        </template>
      </EmptyState>
    </div>
  </div>
</template>
