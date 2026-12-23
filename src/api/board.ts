import { apiClient } from '@/api/client'
import type {
  BoardCreateRequest,
  BoardEditRequest,
  BoardResponse,
  ResponseDto,
} from '@/types/api'

export const boardApi = {
  async getList(): Promise<ResponseDto<BoardResponse[]>> {
    const { data } = await apiClient.get<ResponseDto<BoardResponse[]>>('/api/v1/boards')
    return data
  },

  async get(boardId: number): Promise<ResponseDto<BoardResponse>> {
    const { data } = await apiClient.get<ResponseDto<BoardResponse>>(`/api/v1/boards/${boardId}`)
    return data
  },

  async create(payload: BoardCreateRequest): Promise<ResponseDto<number>> {
    const { data } = await apiClient.post<ResponseDto<number>>('/api/v1/boards', payload)
    return data
  },

  async update(boardId: number, payload: BoardEditRequest): Promise<ResponseDto<void>> {
    const { data } = await apiClient.put<ResponseDto<void>>(`/api/v1/boards/${boardId}`, payload)
    return data
  },

  async remove(boardId: number): Promise<ResponseDto<void>> {
    const { data } = await apiClient.delete<ResponseDto<void>>(`/api/v1/boards/${boardId}`)
    return data
  },
}
