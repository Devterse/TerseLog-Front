<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { PenLine } from '@lucide/vue'
import { postApi } from '@/api/post'
import PaginationBar from '@/components/PaginationBar.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import ErrorState from '@/components/base/ErrorState.vue'
import LoadingState from '@/components/base/LoadingState.vue'
import HomePostItem from '@/components/home/HomePostItem.vue'
import HomeSearch from '@/components/home/HomeSearch.vue'
import { useRequest } from '@/composables/useRequest'
import { useAuthStore } from '@/stores/auth'
import { useBoardStore } from '@/stores/board'
import { lastExistingPage, parsePage } from '@/utils/pageQuery'

const RECENT_SIZE = 5
const SEARCH_SIZE = 10

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const boardStore = useBoardStore()

// 찾은 말과 페이지는 주소에 둔다. 글을 읽고 뒤로 오거나 새로고침해도 찾은 목록이 그대로다
const input = ref('')
const keyword = ref('')
const page = ref(1)

const { data: posts, loading, error, execute } = useRequest(
  () =>
    postApi
      .getAll(keyword.value ? { keyValue: keyword.value, page: page.value, size: SEARCH_SIZE } : { size: RECENT_SIZE })
      .then((res) => res.data),
  { fallbackError: '잠시 뒤 다시 시도해 주세요.' },
)

function openSearch(nextKeyword: string, nextPage = 1, { replace = false } = {}) {
  const query: Record<string, string> = {}
  if (nextKeyword) query.keyValue = nextKeyword
  if (nextPage > 1) query.page = String(nextPage)
  router.push({ name: 'home', query, replace })
}

watch(
  () => [route.query.keyValue, route.query.page],
  ([keyValue, pageValue]) => {
    // 다른 화면으로 떠날 때(라우트가 먼저 바뀜) 요청하지 않는다
    if (route.name !== 'home') return
    keyword.value = typeof keyValue === 'string' ? keyValue.trim() : ''
    input.value = keyword.value
    page.value = keyword.value ? parsePage(pageValue) : 1
    execute()
  },
  { immediate: true },
)

const missingPage = computed(() => page.value > 1 && posts.value?.content.length === 0)
watch(posts, (p) => {
  if (!p || !missingPage.value || route.name !== 'home') return
  openSearch(keyword.value, lastExistingPage(page.value, p.totalPages), { replace: true })
})

const canWrite = computed(() => boardStore.boards.some(auth.canWriteToBoard))
// 게시판이 하나도 없으면 글도 쓸 수 없다. 관리자에게만 만드는 곳을 알려 준다
const needsBoard = computed(() => auth.isAdmin && boardStore.loaded && boardStore.boards.length === 0)
</script>

<template>
  <div class="mx-auto max-w-[704px] px-5 pb-24 sm:px-8" :class="keyword ? 'pt-6 sm:pt-14' : 'pt-12 sm:pt-32'">
    <h1 v-if="keyword" class="sr-only">‘{{ keyword }}’ 검색 결과</h1>
    <h1 v-else class="mb-8 text-center text-[28px] leading-[1.3] font-bold tracking-[-0.03em] text-fg sm:mb-10 sm:text-[40px]">
      무엇을 찾고 있나요?
    </h1>

    <HomeSearch
      v-model="input"
      :searched="keyword !== ''"
      @search="openSearch(input.trim())"
      @clear="openSearch('')"
    />

    <section :aria-label="keyword ? '찾은 글' : '방금 올라온 글'" :class="keyword ? 'mt-8' : 'mt-10 sm:mt-12'">
      <div v-if="!keyword" class="mb-4 flex min-h-9 items-center justify-between gap-3 px-1">
        <h2 class="text-lg font-bold tracking-tight text-fg sm:text-xl">방금 올라온 글</h2>
        <BaseButton v-if="canWrite" :to="{ name: 'post-create' }"><PenLine :size="15" aria-hidden="true" /> 글쓰기</BaseButton>
      </div>

      <BaseCard v-if="loading || missingPage" padding="none">
        <LoadingState :message="keyword ? '글을 찾는 중...' : '새 글을 불러오는 중...'" padding="lg" />
      </BaseCard>

      <ErrorState v-else-if="error" :message="error" title="글을 불러오지 못했습니다">
        <template #action>
          <BaseButton variant="secondary" size="sm" @click="execute()">다시 시도</BaseButton>
        </template>
      </ErrorState>

      <EmptyState
        v-else-if="posts && posts.content.length === 0 && keyword"
        title="찾은 글이 없어요"
        message="다른 말로 다시 찾아보세요."
      />
      <EmptyState
        v-else-if="posts && posts.content.length === 0"
        title="아직 올라온 글이 없어요"
        :message="needsBoard ? '먼저 게시판을 만들어 주세요.' : '첫 글이 올라오면 여기에 보여요.'"
      >
        <template #action>
          <BaseButton v-if="needsBoard" to="/admin" size="sm">관리자 콘솔로 이동</BaseButton>
        </template>
      </EmptyState>

      <template v-else-if="posts">
        <p v-if="keyword" role="status" class="mb-4 px-1 text-[17px] font-bold tracking-tight text-fg">
          글 {{ posts.totalElements.toLocaleString() }}개를 찾았어요
        </p>
        <BaseCard padding="none">
          <ol class="p-2 sm:py-3">
            <HomePostItem v-for="post in posts.content" :key="post.id" :post="post" :keyword="keyword" />
          </ol>
        </BaseCard>
        <PaginationBar
          v-if="keyword"
          :page="posts.page"
          :total-pages="posts.totalPages"
          @change="(p) => openSearch(keyword, p)"
        />
      </template>
    </section>
  </div>
</template>
