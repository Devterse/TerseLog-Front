import { ref } from 'vue'
import { defineStore } from 'pinia'
import { boardApi } from '@/api/board'
import type { BoardResponse } from '@/types/api'
import { getErrorMessage } from '@/utils/error'

export const useBoardStore = defineStore('board', () => {
  const boards = ref<BoardResponse[]>([])
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref<string | null>(null)
  // 진행 중인 요청. 동시에 여러 곳에서 불러도 GET은 한 번만 보낸다
  let pending: Promise<BoardResponse[]> | null = null
  // 진행 중 요청 뒤에 예약된 force 재요청. 그 사이 force가 여러 번 와도 한 번만 더 보낸다
  let refetch: Promise<BoardResponse[]> | null = null

  // force가 아니면 진행 중 요청을 재사용한다. force면 진행 중 요청이 끝난 뒤 새로 한 번 더 요청한다
  // (게시판 생성·삭제 직후, 변경 전에 시작된 요청 결과를 받지 않도록)
  function fetchBoards(force = false): Promise<BoardResponse[]> {
    if (pending) {
      if (!force) return pending
      refetch ??= pending
        .catch(() => undefined)
        .then(() => {
          refetch = null
          return fetchBoards(true)
        })
      return refetch
    }
    if (loaded.value && !force) return Promise.resolve(boards.value)

    loading.value = true
    error.value = null
    pending = boardApi
      .getList()
      .then((res) => {
        boards.value = res.data ?? []
        loaded.value = true
        return boards.value
      })
      .catch((err: unknown) => {
        error.value = getErrorMessage(err, '게시판 목록을 불러오지 못했습니다.')
        throw err
      })
      .finally(() => {
        loading.value = false
        pending = null
      })
    return pending
  }

  function getById(id: number): BoardResponse | undefined {
    return boards.value.find((b) => b.id === id)
  }

  return {
    boards,
    loading,
    loaded,
    error,
    fetchBoards,
    getById,
  }
})
