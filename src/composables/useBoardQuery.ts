import { ref, toValue, type MaybeRefOrGetter } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { PostSearchType, PostSortType } from '@/types/api'

// 백엔드 page는 32비트 정수라 넘으면 400이다
const MAX_PAGE = 2147483647

interface QueryOverrides {
  boardId: number
  page: number
  sortType: PostSortType
  searchType: '' | PostSearchType
  keyValue: string
}

// 게시판 목록 화면의 검색·정렬·페이지 상태와 URL 쿼리를 맞춘다.
// URL이 원본이고, 상태는 syncFromQuery()로 URL에서 읽는다. 바꿀 때는 pushQuery()로 URL을 바꾼다.
export function useBoardQuery(activeBoardId: MaybeRefOrGetter<number | null>) {
  const route = useRoute()
  const router = useRouter()

  const searchType = ref<'' | PostSearchType>('')
  const searchInput = ref('')
  const sortType = ref<PostSortType>('RECENT')
  const page = ref(1)

  function syncFromQuery() {
    const qSort = route.query.sortType
    sortType.value = qSort === 'COMMENT' || qSort === 'HITS' || qSort === 'RECENT' ? qSort : 'RECENT'

    const qSearchType = route.query.searchType
    searchType.value = qSearchType === 'TITLE' || qSearchType === 'CONTENT' ? qSearchType : ''

    searchInput.value = typeof route.query.keyValue === 'string' ? route.query.keyValue : ''

    const qPage = Number(route.query.page)
    page.value = Number.isInteger(qPage) && qPage >= 1 ? Math.min(qPage, MAX_PAGE) : 1
  }

  // RECENT·page 1은 생략하고, searchType은 keyValue가 있을 때만 넣는다. page를 주지 않으면 1페이지로 간다.
  // replace: 잘못된 주소를 고칠 때처럼 뒤로 가기에 남기지 않는다
  function pushQuery(overrides: Partial<QueryOverrides> = {}, { replace = false } = {}) {
    const targetBoardId = overrides.boardId ?? toValue(activeBoardId)
    if (!targetBoardId) return

    const nextSort = overrides.sortType ?? sortType.value
    const nextSearchType = overrides.searchType ?? searchType.value
    const nextKeyValue = (overrides.keyValue ?? searchInput.value).trim()
    const nextPage = overrides.page ?? 1

    const query: Record<string, string> = {}
    if (nextSort !== 'RECENT') query.sortType = nextSort
    if (nextKeyValue) {
      query.keyValue = nextKeyValue
      if (nextSearchType) query.searchType = nextSearchType
    }
    if (nextPage > 1) query.page = String(nextPage)

    router.push({ name: 'board', params: { boardId: targetBoardId }, query, replace })
  }

  return { searchType, searchInput, sortType, page, syncFromQuery, pushQuery }
}
