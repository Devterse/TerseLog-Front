<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { ChevronLeft, Save } from '@lucide/vue'
import { draftApi } from '@/api/draft'
import { postApi } from '@/api/post'
import VisibilityPicker from '@/components/editor/VisibilityPicker.vue'
import MarkdownEditor, { type ViewMode } from '@/components/MarkdownEditor.vue'
import AlertBox from '@/components/base/AlertBox.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import ErrorState from '@/components/base/ErrorState.vue'
import IconButton from '@/components/base/IconButton.vue'
import LoadingState from '@/components/base/LoadingState.vue'
import SegmentedControl from '@/components/base/SegmentedControl.vue'
import { usePostDraft } from '@/composables/usePostDraft'
import { useRequest } from '@/composables/useRequest'
import { useSubmit } from '@/composables/useSubmit'
import { useUnsavedGuard } from '@/composables/useUnsavedGuard'
import { useAuthStore } from '@/stores/auth'
import { useBoardStore } from '@/stores/board'
import { useToastStore } from '@/stores/toast'
import type { PostVisibility } from '@/types/api'
import { formatDateTime } from '@/utils/date'
import { getErrorMessage } from '@/utils/error'
import { latestCall } from '@/utils/latestCall'
import { LIMITS } from '@/utils/validation'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const boardStore = useBoardStore()
const toast = useToastStore()

const isEditMode = computed(() => route.name === 'post-edit')
const postId = computed(() => (isEditMode.value ? Number(route.params.postId) : null))

const loading = ref(true)
const loadError = ref<string | null>(null)
const originalBoardId = ref<number | null>(null)
// 관리자는 남의 글을 고칠 수 있지만 공개 범위는 작성자만 바꾼다
const canChangeVisibility = ref(true)

// 이미지를 올리는 중에 저장하면 그 이미지가 글에서 빠지므로 끝날 때까지 저장을 막는다
const uploading = ref(false)

// 보기 모드는 상단 바에서 바꾸고 MarkdownEditor에 넘긴다
const viewMode = ref<ViewMode>('split')
// "분할"은 md(768px) 이상에서만 보인다. 모바일 폭에서 분할이 선택돼 있으면 작성으로 바꿔 선택 표시가 사라지지 않게 한다
// 휴대폰에서 상단 바가 한 줄에 들어가게 좌우 여백을 줄인다
const NARROW_TAB = 'max-sm:px-2 max-[379px]:px-1.5'
const VIEW_OPTIONS: readonly { value: ViewMode; label: string; class?: string }[] = [
  { value: 'write', label: '작성', class: NARROW_TAB },
  { value: 'split', label: '분할', class: 'hidden md:inline-block' },
  { value: 'preview', label: '미리보기', class: NARROW_TAB },
]
let desktopQuery: MediaQueryList | null = null
function syncViewModeToWidth() {
  if (desktopQuery && !desktopQuery.matches && viewMode.value === 'split') viewMode.value = 'write'
}
onMounted(() => {
  desktopQuery = window.matchMedia('(min-width: 768px)')
  syncViewModeToWidth()
  desktopQuery.addEventListener('change', syncViewModeToWidth)
})
onUnmounted(() => {
  desktopQuery?.removeEventListener('change', syncViewModeToWidth)
  desktopQuery = null
})

const form = reactive({
  boardId: 0,
  title: '',
  content: '',
  visibility: 'PUBLIC' as PostVisibility,
})

// 불러오거나 저장한 시점의 값. 지금 값과 다르면 저장하지 않은 내용이 있는 것이다
const savedForm = ref({ ...form })
function markSaved() {
  savedForm.value = { ...form }
}
const dirty = computed(
  () =>
    form.boardId !== savedForm.value.boardId ||
    form.title !== savedForm.value.title ||
    form.content !== savedForm.value.content ||
    form.visibility !== savedForm.value.visibility,
)
useUnsavedGuard(dirty)

// 새 글만 임시저장한다(이미 공개된 글의 수정은 하지 않는다)
const isBlank = computed(() => !form.title.trim() && !form.content.trim())
const isTooLong = computed(() => form.content.length > LIMITS.POST_CONTENT_MAX)
const {
  draftId,
  saving: savingDraft,
  savedAt: draftSavedAt,
  error: draftError,
  save: saveDraft,
  settle: settleDraft,
  reset: resetDraft,
} = usePostDraft({
  dirty,
  read: () => ({ boardId: form.boardId || null, title: form.title, content: form.content, visibility: form.visibility }),
  canAutosave: () => !isEditMode.value && !loading.value && !submitting.value && !isBlank.value && !isTooLong.value,
  onSaved: (saved) => {
    savedForm.value = { ...saved, boardId: saved.boardId ?? 0 }
    // 새로고침해도 이어 쓰게 주소에 남긴다
    if (route.name === 'post-create' && draftIdInUrl() !== draftId.value) {
      void router.replace({ params: route.params, query: { ...route.query, draft: draftId.value } })
    }
  },
})

function draftIdInUrl(): number | null {
  return Number(route.query.draft) || null
}

async function handleSaveDraft() {
  if (isBlank.value) {
    toast.info('저장할 내용이 없습니다.')
  } else if (isTooLong.value) {
    toast.error(`내용은 ${LIMITS.POST_CONTENT_MAX.toLocaleString()}자까지 저장할 수 있습니다.`)
  } else if (await saveDraft()) {
    toast.success('임시저장했습니다.')
  } else if (draftError.value) {
    toast.error(draftError.value)
  }
}

// 이어 쓸 글이 있는지 알려 주는 부가 정보라 불러오지 못해도 알리지 않는다
const { data: drafts, execute: loadDrafts } = useRequest(async () => (await draftApi.getList()).data)

// 수정 모드에서는 권한이 없어도 원래 게시판은 남긴다
const selectableBoards = computed(() =>
  boardStore.boards.filter(
    (b) => auth.canWriteToBoard(b) || (isEditMode.value && b.id === originalBoardId.value),
  ),
)

function fillForm(values: typeof form) {
  Object.assign(form, values)
  markSaved()
}

async function openPost(id: number, isLatest: () => boolean) {
  const { data: post } = await postApi.get(id)
  if (!isLatest()) return
  if (!auth.canManageResource(post.user.id)) {
    loadError.value = '이 게시글을 수정할 권한이 없습니다.'
    return
  }
  originalBoardId.value = post.board.id
  canChangeVisibility.value = auth.user?.id === post.user.id
  fillForm({ boardId: post.board.id, title: post.title, content: post.content, visibility: post.visibility })
}

async function openDraft(id: number, isLatest: () => boolean) {
  const { data: draft } = await draftApi.get(id)
  if (!isLatest()) return
  const board = draft.boardId === null ? undefined : boardStore.getById(draft.boardId)
  // 그 사이 쓸 수 없게 된 게시판이면 다시 고르게 비워 둔다
  const boardId = board && auth.canWriteToBoard(board) ? board.id : 0
  fillForm({ boardId, title: draft.title, content: draft.content, visibility: draft.visibility })
  resetDraft(draft.id, draft.updateAt)
}

function openNewPost() {
  void loadDrafts()
  // 메인페이지에서 오면 게시판이 정해지지 않았다. 쓸 수 있는 곳이 하나뿐일 때만 미리 골라 둔다
  if (!route.params.boardId) {
    const [only, ...others] = selectableBoards.value
    fillForm({ boardId: only && others.length === 0 ? only.id : 0, title: '', content: '', visibility: 'PUBLIC' })
    return
  }
  const board = boardStore.getById(Number(route.params.boardId))
  if (!board) {
    loadError.value = '존재하지 않는 게시판입니다.'
  } else if (!auth.canWriteToBoard(board)) {
    loadError.value = '이 게시판에 글을 쓸 권한이 없습니다.'
  } else {
    fillForm({ boardId: board.id, title: '', content: '', visibility: 'PUBLIC' })
  }
}

// 라우트가 연달아 바뀌면 init이 겹쳐 불린다. 마지막 호출의 결과만 폼에 반영한다
const nextInit = latestCall()

async function init() {
  const isLatest = nextInit()
  loading.value = true
  loadError.value = null
  clearErrors()
  uploading.value = false
  fillForm({ boardId: 0, title: '', content: '', visibility: 'PUBLIC' })
  originalBoardId.value = null
  canChangeVisibility.value = true
  resetDraft()
  try {
    await boardStore.fetchBoards()
    if (!isLatest()) return

    const urlDraftId = draftIdInUrl()
    if (isEditMode.value && postId.value) await openPost(postId.value, isLatest)
    else if (urlDraftId) await openDraft(urlDraftId, isLatest)
    else openNewPost()
  } catch (err) {
    if (!isLatest()) return
    loadError.value = getErrorMessage(err, '화면 초기화에 실패했습니다.')
  } finally {
    if (isLatest()) loading.value = false
  }
}

const {
  submitting,
  error: formError,
  fieldErrors,
  hasFieldErrors,
  submit,
  setFieldError,
  clearErrors,
} = useSubmit(
  async (title: string) => {
    if (isEditMode.value && postId.value) {
      await postApi.update(postId.value, {
        boardId: form.boardId,
        title,
        content: form.content,
        visibility: form.visibility,
      })
      markSaved()
      toast.success('게시글이 수정되었습니다.')
      router.replace({ name: 'post-detail', params: { postId: postId.value } })
    } else {
      await settleDraft()
      const res = await postApi.create(form.boardId, {
        title,
        content: form.content,
        draftId: draftId.value ?? undefined,
        visibility: form.visibility,
      })
      markSaved()
      toast.success(form.visibility === 'PRIVATE' ? '나만 보는 글로 저장했습니다.' : '게시글이 등록되었습니다.')
      router.replace({ name: 'post-detail', params: { postId: res.data } })
    }
  },
  { fallbackError: '저장 중 오류가 발생했습니다.' },
)

const submitLabel = computed(() => {
  if (submitting.value) return '저장 중...'
  if (uploading.value) return '이미지 올리는 중...'
  if (isEditMode.value) return '수정 완료'
  return form.visibility === 'PRIVATE' ? '저장하기' : '게시하기'
})

async function handleSubmit() {
  if (uploading.value) return
  clearErrors()

  const trimmedTitle = form.title.trim()
  if (!trimmedTitle) {
    setFieldError('title', '제목을 입력해주세요.')
  } else if (trimmedTitle.length > LIMITS.POST_TITLE_MAX) {
    setFieldError('title', `제목은 ${LIMITS.POST_TITLE_MAX}자 이하로 입력해주세요.`)
  }

  if (!form.content.trim()) {
    setFieldError('content', '내용을 입력해주세요.')
  } else if (isTooLong.value) {
    setFieldError('content', `내용은 ${LIMITS.POST_CONTENT_MAX.toLocaleString()}자 이하로 입력해주세요.`)
  }

  if (!form.boardId) {
    setFieldError('boardId', '게시판을 선택해주세요.')
  }

  if (hasFieldErrors.value) return
  await submit(trimmedTitle)
}

function goBack() {
  if (isEditMode.value && postId.value) {
    router.push({ name: 'post-detail', params: { postId: postId.value } })
  } else if (form.boardId) {
    router.push({ name: 'board', params: { boardId: form.boardId } })
  } else {
    router.push({ name: 'home' })
  }
}

// 작성 ↔ 수정, 다른 글로 주소가 바뀌어도(같은 컴포넌트 재사용) 다시 초기화한다. 편집 화면을 떠날 때는 무시
watch(
  [() => route.name, () => route.params.boardId, () => route.params.postId, () => route.query.draft],
  ([name, boardId, postId], previous) => {
    // 방금 임시저장한 번호를 주소에 남긴 것이다(onSaved). 쓰던 내용을 그대로 둔다
    const sameParams = name === previous[0] && boardId === previous[1] && postId === previous[2]
    if (sameParams && draftIdInUrl() !== null && draftIdInUrl() === draftId.value) return
    if (route.name === 'post-create' || route.name === 'post-edit') init()
  },
  { immediate: true },
)
</script>

<template>
  <div>
    <div v-if="loading || loadError" class="mx-auto max-w-[680px] px-4 pt-14 pb-24 sm:px-6 sm:pt-[72px]">
      <LoadingState v-if="loading" message="작성 화면을 준비하는 중..." padding="lg" />

      <ErrorState v-else-if="loadError" :message="loadError" title="작성할 수 없습니다" size="lg">
        <template #action>
          <BaseButton to="/" size="sm">홈으로 이동</BaseButton>
        </template>
      </ErrorState>
    </div>

    <form v-else class="pb-24" @submit.prevent="handleSubmit">
      <!-- 상단 바: 돌아가기 · 게시판 선택 · 보기 모드(작성/분할/미리보기) · 저장. 넓은 화면은 오른쪽 위 종 자리를 비우고, 휴대폰은 돌아가기 없이 한 줄에 다 보인다. 보기 모드는 MarkdownEditor에 넘긴다 -->
      <div class="border-b border-line">
        <div
          class="mx-auto flex min-h-14 max-w-[1200px] items-center justify-between gap-1.5 px-3 py-2.5 max-[379px]:gap-1 sm:flex-wrap sm:gap-x-4 sm:gap-y-2 sm:px-6 lg:pr-20"
        >
          <div class="flex min-w-0 items-center gap-2.5 max-sm:flex-1 sm:flex-wrap">
            <IconButton label="돌아가기" size="lg" class="max-sm:hidden" @click="goBack">
              <ChevronLeft :size="17" />
            </IconButton>
            <h1 class="sr-only">{{ isEditMode ? '게시글 수정' : '새 게시글 작성' }}</h1>
            <span class="shrink-0 text-sm text-muted max-sm:hidden" aria-hidden="true">게시판</span>
            <BaseSelect
              id="post-board"
              v-model="form.boardId"
              label="게시판"
              hide-label
              size="sm"
              :error="fieldErrors.boardId"
              hide-error
              class="min-w-0 max-w-[12rem] max-sm:flex-1"
            >
              <option v-if="!form.boardId" :value="0" disabled>게시판 선택</option>
              <option v-for="board in selectableBoards" :key="board.id" :value="board.id">
                {{ board.name }}
              </option>
            </BaseSelect>
          </div>

          <div class="flex shrink-0 items-center gap-1.5 max-[379px]:gap-1 sm:flex-wrap sm:gap-3">
            <SegmentedControl v-model="viewMode" :options="VIEW_OPTIONS" label="보기 방식" variant="boxed" />
            <!-- 휴대폰은 게시판 이름이 읽히게 아이콘만 보인다(이름은 스크린리더에 남는다) -->
            <BaseButton v-if="!isEditMode" variant="secondary" title="임시저장" class="max-sm:w-9 max-sm:px-0" :disabled="savingDraft || submitting" @click="handleSaveDraft">
              <Save :size="16" class="sm:hidden" aria-hidden="true" />
              <span class="max-sm:sr-only">임시저장</span>
            </BaseButton>
            <BaseButton type="submit" class="max-sm:px-2.5 max-[379px]:px-2" :loading="submitting || uploading">
              {{ submitLabel }}
            </BaseButton>
          </div>
        </div>
        <p v-if="fieldErrors.boardId" class="mx-auto max-w-[1200px] px-4 pb-2.5 text-xs text-danger sm:px-6" aria-hidden="true">
          {{ fieldErrors.boardId }}
        </p>
      </div>

      <div class="mx-auto max-w-[1200px] px-4 pt-6 sm:px-6 sm:pt-12">
        <div v-if="!isEditMode" class="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs">
          <p :class="draftError ? 'text-danger' : 'text-subtle'">
            <template v-if="savingDraft">임시저장 중...</template>
            <template v-else-if="draftError">{{ draftError }}</template>
            <template v-else-if="isTooLong">글이 너무 길어 임시저장되지 않습니다.</template>
            <template v-else-if="draftSavedAt">{{ formatDateTime(draftSavedAt) }} 임시저장됨</template>
            <template v-else>쓰는 동안 자동으로 임시저장됩니다.</template>
          </p>
          <RouterLink
            :to="{ name: 'drafts' }"
            class="rounded-sm text-muted transition-colors outline-none hover:text-fg focus-visible:ring-2 focus-visible:ring-accent"
          >
            임시저장 목록<template v-if="!draftId && drafts?.length"> ({{ drafts.length }})</template>
          </RouterLink>
        </div>

        <AlertBox v-if="formError" class="mb-6">{{ formError }}</AlertBox>

        <div class="mb-6">
          <div class="mb-2 flex items-center justify-between gap-3">
            <label for="post-title" class="text-sm font-semibold text-fg">제목</label>
            <span class="font-mono text-xs text-subtle">{{ form.title.trim().length }} / {{ LIMITS.POST_TITLE_MAX }}</span>
          </div>
          <input
            id="post-title"
            v-model="form.title"
            type="text"
            :maxlength="LIMITS.POST_TITLE_MAX"
            placeholder="제목을 입력하세요"
            :aria-invalid="fieldErrors.title ? true : undefined"
            :aria-describedby="fieldErrors.title ? 'post-title-msg' : undefined"
            class="h-14 w-full rounded-2xl border bg-surface px-4 text-lg font-semibold tracking-[-0.02em] text-fg outline-none transition-[border-color,box-shadow] placeholder:font-normal placeholder:text-subtle focus:ring-3"
            :class="fieldErrors.title ? 'border-danger focus:ring-danger/15' : 'border-line-strong focus:border-accent/55 focus:ring-accent/15'"
          />
          <p v-if="fieldErrors.title" id="post-title-msg" class="mt-1.5 text-xs text-danger">{{ fieldErrors.title }}</p>
        </div>

        <VisibilityPicker v-if="canChangeVisibility" v-model="form.visibility" class="mb-6" />

        <MarkdownEditor
          v-model="form.content"
          :view-mode="viewMode"
          v-model:uploading="uploading"
          :error="fieldErrors.content"
        />
      </div>
    </form>
  </div>
</template>
