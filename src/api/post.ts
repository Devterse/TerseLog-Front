import { api } from '@/api/client'
import type {
  AdjacentPostsResponse,
  PageResponse,
  PostCreateRequest,
  PostEditRequest,
  PostResponse,
  PostSearchAllParams,
  PostSearchParams,
  PostSummaryResponse,
  ResponseDto,
} from '@/types/api'

// 빈 값은 보내지 않는다. searchType은 검색어가 있을 때만 뜻이 있다
function listParams({ page, size, sortType, searchType, keyValue }: PostSearchParams): Record<string, string | number> {
  const keyword = keyValue?.trim()
  return {
    ...(page && { page }),
    ...(size && { size }),
    ...(sortType && { sortType }),
    ...(keyword && { keyValue: keyword }),
    ...(keyword && searchType && { searchType }),
  }
}

export const postApi = {
  getList(boardId: number, params: PostSearchParams = {}): Promise<ResponseDto<PageResponse<PostSummaryResponse>>> {
    return api.get(`/api/v1/boards/${boardId}/posts`, { params: listParams(params) })
  },

  // 모든 게시판의 글(최근순)
  getAll(params: PostSearchAllParams = {}): Promise<ResponseDto<PageResponse<PostSummaryResponse>>> {
    return api.get('/api/v1/posts', { params: listParams(params) })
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
