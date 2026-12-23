import { api, refreshAccessTokenSingleFlight } from '@/api/client'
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
  login(payload: LoginRequest): Promise<ResponseDto<AuthResponse>> {
    return api.post<AuthResponse>('/api/v1/auth/login', payload)
  },

  refresh(): Promise<string | null> {
    return refreshAccessTokenSingleFlight()
  },

  logout(): Promise<ResponseDto<void>> {
    return api.post<void>('/api/v1/auth/logout')
  },

  logoutAll(): Promise<ResponseDto<void>> {
    return api.post<void>('/api/v1/auth/logout-all')
  },

  resendEmailVerification(payload: EmailVerificationRequest): Promise<ResponseDto<void>> {
    return api.post<void>('/api/v1/auth/email-verification', payload)
  },

  confirmEmailVerification(payload: EmailVerificationConfirmRequest): Promise<ResponseDto<void>> {
    return api.post<void>('/api/v1/auth/email-verification/confirm', payload)
  },

  requestPasswordReset(payload: PasswordResetRequest): Promise<ResponseDto<void>> {
    return api.post<void>('/api/v1/auth/password-reset', payload)
  },

  confirmPasswordReset(payload: PasswordResetConfirmRequest): Promise<ResponseDto<void>> {
    return api.post<void>('/api/v1/auth/password-reset/confirm', payload)
  },

  changePassword(userId: number, payload: PasswordChangeRequest): Promise<ResponseDto<void>> {
    return api.patch<void>(`/api/v1/users/${userId}/password`, payload)
  },

  changeAccount(userId: number, payload: AccountChangeRequest): Promise<ResponseDto<void>> {
    return api.patch<void>(`/api/v1/users/${userId}/account`, payload)
  },

  withdraw(userId: number, payload: UserWithdrawRequest): Promise<ResponseDto<void>> {
    return api.delete<void>(`/api/v1/users/${userId}`, { data: payload })
  },
}
