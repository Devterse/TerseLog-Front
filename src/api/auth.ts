import { apiClient, refreshAccessTokenSingleFlight } from '@/api/client'
import type {
  AccountChangeRequest,
  AuthResponse,
  EmailVerificationConfirmRequest,
  EmailVerificationRequest,
  LoginRequest,
  PasswordChangeRequest,
  PasswordResetConfirmRequest,
  PasswordResetRequest,
  ResponseDto,
  UserWithdrawRequest,
} from '@/types/api'

export const authApi = {
  async login(payload: LoginRequest): Promise<ResponseDto<AuthResponse>> {
    const { data } = await apiClient.post<ResponseDto<AuthResponse>>('/api/v1/auth/login', payload)
    return data
  },

  refresh(): Promise<string | null> {
    return refreshAccessTokenSingleFlight()
  },

  async logout(): Promise<ResponseDto<void>> {
    const { data } = await apiClient.post<ResponseDto<void>>('/api/v1/auth/logout')
    return data
  },

  async logoutAll(): Promise<ResponseDto<void>> {
    const { data } = await apiClient.post<ResponseDto<void>>('/api/v1/auth/logout-all')
    return data
  },

  async resendEmailVerification(payload: EmailVerificationRequest): Promise<ResponseDto<void>> {
    const { data } = await apiClient.post<ResponseDto<void>>(
      '/api/v1/auth/email-verification',
      payload,
    )
    return data
  },

  async confirmEmailVerification(
    payload: EmailVerificationConfirmRequest,
  ): Promise<ResponseDto<void>> {
    const { data } = await apiClient.post<ResponseDto<void>>(
      '/api/v1/auth/email-verification/confirm',
      payload,
    )
    return data
  },

  async requestPasswordReset(payload: PasswordResetRequest): Promise<ResponseDto<void>> {
    const { data } = await apiClient.post<ResponseDto<void>>('/api/v1/auth/password-reset', payload)
    return data
  },

  async confirmPasswordReset(payload: PasswordResetConfirmRequest): Promise<ResponseDto<void>> {
    const { data } = await apiClient.post<ResponseDto<void>>(
      '/api/v1/auth/password-reset/confirm',
      payload,
    )
    return data
  },

  async changePassword(userId: number, payload: PasswordChangeRequest): Promise<ResponseDto<void>> {
    const { data } = await apiClient.patch<ResponseDto<void>>(
      `/api/v1/users/${userId}/password`,
      payload,
    )
    return data
  },

  async changeAccount(userId: number, payload: AccountChangeRequest): Promise<ResponseDto<void>> {
    const { data } = await apiClient.patch<ResponseDto<void>>(
      `/api/v1/users/${userId}/account`,
      payload,
    )
    return data
  },

  async withdraw(userId: number, payload: UserWithdrawRequest): Promise<ResponseDto<void>> {
    const { data } = await apiClient.delete<ResponseDto<void>>(`/api/v1/users/${userId}`, {
      data: payload,
    })
    return data
  },
}
