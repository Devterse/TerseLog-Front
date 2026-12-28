import { onBeforeUnmount, ref, watch, type Ref } from 'vue'
import { draftApi } from '@/api/draft'
import type { PostDraftSaveRequest } from '@/types/api'
import { ApiError, getErrorMessage } from '@/utils/error'
import { latestCall } from '@/utils/latestCall'

// 바뀐 내용을 저장하기까지 기다리는 시간. 계속 입력해도 미루지 않는다
export const AUTOSAVE_DELAY_MS = 10_000
const DRAFT_NOT_FOUND = 'p018'

// 새 글의 임시저장과 자동 저장. 저장 요청은 한 번에 하나만 보낸다(순서가 뒤바뀌거나 두 개로 저장되지 않게).
// - canAutosave: 지금 자동 저장해도 되는지(빈 글, 게시 중 등이면 false)
// - onSaved: 서버에 저장된 값. 저장하는 동안 더 입력했을 수 있으므로 지금 폼 값과 다를 수 있다
export function usePostDraft(options: {
  dirty: Readonly<Ref<boolean>>
  read: () => PostDraftSaveRequest
  canAutosave: () => boolean
  onSaved: (saved: PostDraftSaveRequest) => void
}) {
  const draftId = ref<number | null>(null)
  const saving = ref(false)
  const savedAt = ref<string | null>(null)
  const error = ref<string | null>(null)

  let pending: Promise<boolean> | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  // 다른 글로 바뀐 뒤 도착한 저장 결과를 지금 글에 반영하지 않는다
  const nextPost = latestCall()
  let isCurrent = nextPost()

  async function send(payload: PostDraftSaveRequest): Promise<number> {
    if (draftId.value !== null) {
      try {
        await draftApi.update(draftId.value, payload)
        return draftId.value
      } catch (err) {
        // 다른 탭에서 지웠거나 게시했다. 지금 쓰는 내용을 잃지 않게 새로 저장한다
        if (!(err instanceof ApiError) || err.code !== DRAFT_NOT_FOUND) throw err
      }
    }
    return (await draftApi.create(payload)).data
  }

  async function run(): Promise<boolean> {
    const stillHere = isCurrent
    const payload = options.read()
    saving.value = true
    try {
      const id = await send(payload)
      if (!stillHere()) return false
      draftId.value = id
      savedAt.value = new Date().toISOString()
      error.value = null
      options.onSaved(payload)
      return true
    } catch (err) {
      if (stillHere()) error.value = getErrorMessage(err, '임시저장하지 못했습니다.')
      return false
    } finally {
      if (stillHere()) {
        pending = null
        saving.value = false
        schedule()
      }
    }
  }

  // 지금 내용을 저장한다. 저장 중이면 끝난 뒤 그 사이 바뀐 내용까지 저장한다. 실패하면 false(이유는 error)
  async function save(): Promise<boolean> {
    const stillHere = isCurrent
    while (pending) await pending
    if (!stillHere()) return false
    if (!options.dirty.value && draftId.value !== null) return true
    pending = run()
    return pending
  }

  // 진행 중인 저장이 끝나기를 기다린다(게시 직전. 기다리지 않으면 게시한 뒤 임시저장이 남는다)
  async function settle() {
    while (pending) await pending
  }

  function schedule() {
    clearTimeout(timer)
    if (!options.dirty.value) return
    timer = setTimeout(() => {
      if (options.canAutosave()) void save()
      else schedule()
    }, AUTOSAVE_DELAY_MS)
  }
  watch(options.dirty, schedule)

  // 새로 쓰기 시작하거나(null) 저장해 둔 글을 이어 쓸 때 부른다
  function reset(id: number | null = null, at: string | null = null) {
    isCurrent = nextPost()
    pending = null
    clearTimeout(timer)
    draftId.value = id
    savedAt.value = at
    saving.value = false
    error.value = null
  }
  onBeforeUnmount(() => reset())

  return { draftId, saving, savedAt, error, save, settle, reset }
}
