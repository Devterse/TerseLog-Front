import { onMounted, reactive, ref, watch } from 'vue'
import { commentApi } from '@/api/comment'
import { useToastStore } from '@/stores/toast'
import type { CommentResponse, PageResponse } from '@/types/api'
import { getErrorMessage } from '@/utils/error'
import { latestCall, latestCallByKey } from '@/utils/latestCall'
import { LIMITS } from '@/utils/validation'

interface ReplyState {
  open: boolean
  loading: boolean
  error: string | null
  page: number
  data: PageResponse<CommentResponse> | null
}

// 글 하나의 댓글·답글 조회와 등록·수정·삭제 상태. 마운트할 때와 postId가 바뀔 때 1페이지를 불러온다.
// onChanged: 등록·삭제로 댓글 수가 달라졌을 때 부른다
export function useComments(postId: () => number, onChanged: () => void) {
  const toast = useToastStore()

  const loading = ref(false)
  const loadError = ref<string | null>(null)
  const pageData = ref<PageResponse<CommentResponse> | null>(null)
  const currentPage = ref(1)

  const newComment = ref('')
  const submitting = ref(false)

  const repliesMap = reactive<Record<number, ReplyState>>({})

  const replyTargetId = ref<number | null>(null)
  const replyContent = ref('')
  const replySubmitting = ref(false)

  const editingId = ref<number | null>(null)
  const editContent = ref('')
  const editSubmitting = ref(false)

  // 늦게 도착한 이전 조회 응답은 무시한다(댓글은 전체, 답글은 parentId별로 마지막 호출만 반영)
  const nextCommentsLoad = latestCall()
  const nextRepliesLoad = latestCallByKey<number>()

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
    const isLatest = nextCommentsLoad()
    loading.value = true
    loadError.value = null
    try {
      const res = await commentApi.getParentComments(postId(), { page, size: 20 })
      if (!isLatest()) return
      // 삭제로 없어진 페이지면 남아 있는 마지막 페이지를 불러온다(page - 1: 조회가 끝없이 반복되지 않게 한다)
      if (!res.data.content.length && page > 1) {
        await loadComments(Math.max(1, Math.min(res.data.totalPages, page - 1)))
        return
      }
      pageData.value = res.data
      currentPage.value = res.data.page
    } catch (err) {
      if (!isLatest()) return
      const message = getErrorMessage(err, '댓글을 불러오지 못했습니다.')
      // 보여줄 목록이 없으면 목록 자리에, 있으면 목록을 유지하고 토스트로 알린다
      if (pageData.value) toast.error(message)
      else loadError.value = message
    } finally {
      if (isLatest()) loading.value = false
    }
  }

  function ensureReplyState(parentId: number): ReplyState {
    if (!repliesMap[parentId]) {
      repliesMap[parentId] = { open: false, loading: false, error: null, page: 1, data: null }
    }
    return repliesMap[parentId]
  }

  // toLast: 조회해 보니 뒤에 페이지가 더 있으면 마지막 페이지를 불러온다
  async function loadReplies(parentId: number, page = 1, toLast = false) {
    const isLatest = nextRepliesLoad(parentId)
    const state = ensureReplyState(parentId)
    state.open = true
    state.loading = true
    state.error = null
    try {
      const res = await commentApi.getReplies(postId(), parentId, { page, size: 20 })
      if (!isLatest()) return
      const { totalPages, content } = res.data
      if (toLast && totalPages > page) {
        await loadReplies(parentId, totalPages)
        return
      }
      // 삭제로 없어진 페이지면 남아 있는 마지막 페이지를 불러온다(loadComments와 같은 규칙)
      if (!content.length && page > 1) {
        await loadReplies(parentId, Math.max(1, Math.min(totalPages, page - 1)))
        return
      }
      state.data = res.data
      state.page = res.data.page
    } catch (err) {
      if (!isLatest()) return
      const message = getErrorMessage(err, '답글을 불러오지 못했습니다.')
      if (state.data) toast.error(message)
      else state.error = message
    } finally {
      if (isLatest()) state.loading = false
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
      await commentApi.create(postId(), { content })
      newComment.value = ''
      toast.success('댓글이 등록되었습니다.')
      await loadComments(1)
      onChanged()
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
      await commentApi.create(postId(), { content, parentId })
      replyContent.value = ''
      replyTargetId.value = null
      toast.success('답글이 등록되었습니다.')
      await loadComments(currentPage.value)
      // 답글은 오래된 순이라 새 답글은 마지막 페이지에 있다
      await loadReplies(parentId, repliesMap[parentId]?.data?.totalPages || 1, true)
      onChanged()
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
      await commentApi.update(postId(), comment.id, { content })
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
      await commentApi.remove(postId(), comment.id)
      toast.success('댓글이 삭제되었습니다.')
      await loadComments(currentPage.value)
      if (parentIdForReload) {
        // 삭제 표시된 부모는 마지막 답글과 함께 지워진다. 목록에 없는 부모의 답글은 조회하지 않는다
        const parentListed = pageData.value?.content.some((c) => c.id === parentIdForReload)
        if (!parentListed) delete repliesMap[parentIdForReload]
        else if (repliesMap[parentIdForReload]?.open) {
          await loadReplies(parentIdForReload, repliesMap[parentIdForReload].page)
        }
      }
      onChanged()
    } catch (err) {
      toast.error(getErrorMessage(err, '댓글 삭제에 실패했습니다.'))
    }
  }

  watch(postId, () => {
    currentPage.value = 1
    Object.keys(repliesMap).forEach((k) => delete repliesMap[Number(k)])
    loadComments(1)
  })

  onMounted(() => {
    loadComments(1)
  })

  return {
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
  }
}
