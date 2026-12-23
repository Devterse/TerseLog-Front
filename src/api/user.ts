import { apiClient } from '@/api/client'
import type {
  PageResponse,
  PagingParams,
  ResponseDto,
  UserEditRequest,
  UserJoinRequest,
  UserResponse,
  UserRoleUpdateRequest,
} from '@/types/api'

export const userApi = {
  async join(payload: UserJoinRequest): Promise<ResponseDto<number>> {
    const { data } = await apiClient.post<ResponseDto<number>>('/api/v1/users', payload)
    return data
  },

  async getMe(): Promise<ResponseDto<UserResponse>> {
    const { data } = await apiClient.get<ResponseDto<UserResponse>>('/api/v1/users/me')
    return data
  },

  async getById(id: number): Promise<ResponseDto<UserResponse>> {
    const { data } = await apiClient.get<ResponseDto<UserResponse>>(`/api/v1/users/${id}`)
    return data
  },

  async getAll(params: PagingParams = {}): Promise<ResponseDto<PageResponse<UserResponse>>> {
    const { data } = await apiClient.get<ResponseDto<PageResponse<UserResponse>>>('/api/v1/users', {
      params,
    })
    return data
  },

  async updateNickname(id: number, payload: UserEditRequest): Promise<ResponseDto<void>> {
    const { data } = await apiClient.put<ResponseDto<void>>(`/api/v1/users/${id}`, payload)
    return data
  },

  async changeRole(id: number, payload: UserRoleUpdateRequest): Promise<ResponseDto<void>> {
    const { data } = await apiClient.patch<ResponseDto<void>>(`/api/v1/users/${id}/role`, payload)
    return data
  },
}
