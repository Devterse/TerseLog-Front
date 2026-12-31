import { api } from '@/api/client'
import type {
  AdjacentPostsResponse,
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

    return api.get<PageResponse<PostSummaryResponse>>(`/api/v1/boards/${boardId}/posts`, {
      params: cleanParams,
    })
  },

  get(postId: number): Promise<ResponseDto<PostResponse>> {
    return api.get<PostResponse>(`/api/v1/posts/${postId}`)
  },

  // 이전 글·다음 글
  getAdjacent(postId: number): Promise<ResponseDto<AdjacentPostsResponse>> {
    return api.get<AdjacentPostsResponse>(`/api/v1/posts/${postId}/adjacent`)
  },

  create(boardId: number, payload: PostCreateRequest): Promise<ResponseDto<number>> {
    return api.post<number>(`/api/v1/boards/${boardId}/posts`, payload)
  },

  update(postId: number, payload: PostEditRequest): Promise<ResponseDto<void>> {
    return api.put<void>(`/api/v1/posts/${postId}`, payload)
  },

  remove(postId: number): Promise<ResponseDto<void>> {
    return api.delete<void>(`/api/v1/posts/${postId}`)
  },
}
