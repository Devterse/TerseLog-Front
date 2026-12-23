import { apiClient } from '@/api/client'
import type {
  PageResponse,
  PostCreateRequest,
  PostEditRequest,
  PostResponse,
  PostSearchParams,
  PostSummaryResponse,
  ResponseDto,
} from '@/types/api'

export const postApi = {
  async getList(
    boardId: number,
    params: PostSearchParams = {},
  ): Promise<ResponseDto<PageResponse<PostSummaryResponse>>> {
    const cleanParams: Record<string, string | number> = {}
    if (params.page) cleanParams.page = params.page
    if (params.size) cleanParams.size = params.size
    if (params.sortType) cleanParams.sortType = params.sortType
    if (params.keyValue && params.keyValue.trim()) {
      cleanParams.keyValue = params.keyValue.trim()
      if (params.searchType) {
        cleanParams.searchType = params.searchType
      }
    }

    const { data } = await apiClient.get<ResponseDto<PageResponse<PostSummaryResponse>>>(
      `/api/v1/boards/${boardId}/posts`,
      { params: cleanParams },
    )
    return data
  },

  async get(postId: number): Promise<ResponseDto<PostResponse>> {
    const { data } = await apiClient.get<ResponseDto<PostResponse>>(`/api/v1/posts/${postId}`)
    return data
  },

  async create(boardId: number, payload: PostCreateRequest): Promise<ResponseDto<number>> {
    const { data } = await apiClient.post<ResponseDto<number>>(
      `/api/v1/boards/${boardId}/posts`,
      payload,
    )
    return data
  },

  async update(postId: number, payload: PostEditRequest): Promise<ResponseDto<void>> {
    const { data } = await apiClient.put<ResponseDto<void>>(`/api/v1/posts/${postId}`, payload)
    return data
  },

  async remove(postId: number): Promise<ResponseDto<void>> {
    const { data } = await apiClient.delete<ResponseDto<void>>(`/api/v1/posts/${postId}`)
    return data
  },
}
