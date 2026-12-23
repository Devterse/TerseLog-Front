import { api } from '@/api/client'
import type {
  CommentCreateRequest,
  CommentEditRequest,
  CommentResponse,
  PageResponse,
  PagingParams,
  ResponseDto,
} from '@/types/api'

export const commentApi = {
  getParentComments(
    postId: number,
    params: PagingParams = {},
  ): Promise<ResponseDto<PageResponse<CommentResponse>>> {
    return api.get<PageResponse<CommentResponse>>(`/api/v1/posts/${postId}/comments`, { params })
  },

  getReplies(
    postId: number,
    commentId: number,
    params: PagingParams = {},
  ): Promise<ResponseDto<PageResponse<CommentResponse>>> {
    return api.get<PageResponse<CommentResponse>>(
      `/api/v1/posts/${postId}/comments/${commentId}/replies`,
      { params },
    )
  },

  create(postId: number, payload: CommentCreateRequest): Promise<ResponseDto<number>> {
    return api.post<number>(`/api/v1/posts/${postId}/comments`, payload)
  },

  update(
    postId: number,
    commentId: number,
    payload: CommentEditRequest,
  ): Promise<ResponseDto<void>> {
    return api.put<void>(`/api/v1/posts/${postId}/comments/${commentId}`, payload)
  },

  remove(postId: number, commentId: number): Promise<ResponseDto<void>> {
    return api.delete<void>(`/api/v1/posts/${postId}/comments/${commentId}`)
  },
}
