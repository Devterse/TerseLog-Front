import { api } from '@/api/client'
import type {
  BoardCreateRequest,
  BoardEditRequest,
  BoardResponse,
  ResponseDto,
} from '@/types/api'

export const boardApi = {
  getList(): Promise<ResponseDto<BoardResponse[]>> {
    return api.get<BoardResponse[]>('/api/v1/boards')
  },

  get(boardId: number): Promise<ResponseDto<BoardResponse>> {
    return api.get<BoardResponse>(`/api/v1/boards/${boardId}`)
  },

  create(payload: BoardCreateRequest): Promise<ResponseDto<number>> {
    return api.post<number>('/api/v1/boards', payload)
  },

  update(boardId: number, payload: BoardEditRequest): Promise<ResponseDto<void>> {
    return api.put<void>(`/api/v1/boards/${boardId}`, payload)
  },

  remove(boardId: number): Promise<ResponseDto<void>> {
    return api.delete<void>(`/api/v1/boards/${boardId}`)
  },
}
