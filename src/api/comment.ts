import { apiClient } from '@/api/client'
import type {
  CommentCreateRequest,
  CommentEditRequest,
  CommentResponse,
  PageResponse,
  PagingParams,
  ResponseDto,
} from '@/types/api'

export const commentApi = {
  async getParentComments(
    postId: number,
    params: PagingParams = {},
  ): Promise<ResponseDto<PageResponse<CommentResponse>>> {
    const { data } = await apiClient.get<ResponseDto<PageResponse<CommentResponse>>>(
      `/api/v1/posts/${postId}/comments`,
      { params },
    )
    return data
  },

  async getReplies(
    postId: number,
    commentId: number,
    params: PagingParams = {},
  ): Promise<ResponseDto<PageResponse<CommentResponse>>> {
    const { data } = await apiClient.get<ResponseDto<PageResponse<CommentResponse>>>(
      `/api/v1/posts/${postId}/comments/${commentId}/replies`,
      { params },
    )
    return data
  },

  async create(postId: number, payload: CommentCreateRequest): Promise<ResponseDto<number>> {
    const { data } = await apiClient.post<ResponseDto<number>>(
      `/api/v1/posts/${postId}/comments`,
      payload,
    )
    return data
  },

  async update(
    postId: number,
    commentId: number,
    payload: CommentEditRequest,
  ): Promise<ResponseDto<void>> {
    const { data } = await apiClient.put<ResponseDto<void>>(
      `/api/v1/posts/${postId}/comments/${commentId}`,
      payload,
    )
    return data
  },

  async remove(postId: number, commentId: number): Promise<ResponseDto<void>> {
    const { data } = await apiClient.delete<ResponseDto<void>>(
      `/api/v1/posts/${postId}/comments/${commentId}`,
    )
    return data
  },
}
