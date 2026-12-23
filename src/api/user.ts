import { api } from '@/api/client'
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
  join(payload: UserJoinRequest): Promise<ResponseDto<number>> {
    return api.post<number>('/api/v1/users', payload)
  },

  getMe(): Promise<ResponseDto<UserResponse>> {
    return api.get<UserResponse>('/api/v1/users/me')
  },

  getById(id: number): Promise<ResponseDto<UserResponse>> {
    return api.get<UserResponse>(`/api/v1/users/${id}`)
  },

  getAll(params: PagingParams = {}): Promise<ResponseDto<PageResponse<UserResponse>>> {
    return api.get<PageResponse<UserResponse>>('/api/v1/users', { params })
  },

  updateNickname(id: number, payload: UserEditRequest): Promise<ResponseDto<void>> {
    return api.put<void>(`/api/v1/users/${id}`, payload)
  },

  changeRole(id: number, payload: UserRoleUpdateRequest): Promise<ResponseDto<void>> {
    return api.patch<void>(`/api/v1/users/${id}/role`, payload)
  },
}
