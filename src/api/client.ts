import axios, {
  type AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios'
import type { AuthResponse, ResponseDto } from '@/types/api'
import { API_BASE_URL } from '@/utils/env'
import { normalizeApiError } from '@/utils/error'

// 인증 헤더 주입 및 401 자동 리프레시용 콜백 (순환 참조 방지)
let accessTokenGetter: () => string | null = () => null
let onTokenRefreshed: (token: string) => void = () => {}
let onSessionExpired: () => void = () => {}
let onRequestSucceeded: () => void = () => {}

export function bindAuthHandlers(handlers: {
  getAccessToken: () => string | null
  setAccessToken: (token: string) => void
  clearSession: () => void
  requestSucceeded?: () => void
}) {
  accessTokenGetter = handlers.getAccessToken
  onTokenRefreshed = handlers.setAccessToken
  onSessionExpired = handlers.clearSession
  onRequestSucceeded = handlers.requestSucceeded ?? (() => {})
}

export const rawClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
})

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
})

// apiClient 요청 후 응답 본문(ResponseDto)만 돌려준다
export const api = {
  get: <T>(url: string, config?: AxiosRequestConfig) =>
    apiClient.get<ResponseDto<T>>(url, config).then((r) => r.data),
  post: <T>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
    apiClient.post<ResponseDto<T>>(url, body, config).then((r) => r.data),
  put: <T>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
    apiClient.put<ResponseDto<T>>(url, body, config).then((r) => r.data),
  patch: <T>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
    apiClient.patch<ResponseDto<T>>(url, body, config).then((r) => r.data),
  delete: <T>(url: string, config?: AxiosRequestConfig) =>
    apiClient.delete<ResponseDto<T>>(url, config).then((r) => r.data),
}

// 세션이 끝났는지 알 수 없는 일시적인 실패(연결 실패·시간 초과 0, 429, 5xx)
function isTemporaryFailure(status: number) {
  return status === 0 || status === 429 || status >= 500
}

// 동시 401 응답 시 Refresh Token 로테이션이 중복 호출되지 않도록 단일 Promise 공유
let refreshPromise: Promise<string | null> | null = null

// 세션이 없거나 만료됐으면 세션을 정리하고 null을 돌려준다. 일시적인 실패면 세션을 그대로 두고 ApiError를 던진다
export async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  if (refreshPromise) return refreshPromise

  refreshPromise = rawClient
    .post<ResponseDto<AuthResponse>>('/api/v1/auth/refresh')
    .then((res) => {
      const token = res.data?.data?.accessToken ?? null
      if (token) {
        onTokenRefreshed(token)
      } else {
        onSessionExpired()
      }
      return token
    })
    .catch((err) => {
      const error = normalizeApiError(err)
      if (isTemporaryFailure(error.status)) throw error
      onSessionExpired()
      return null
    })
    .finally(() => {
      refreshPromise = null
    })

  return refreshPromise
}

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = accessTokenGetter()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// 401이어도 토큰을 갱신해 재시도하지 않는 공개 경로. /logout-all은 로그인이 필요한 API라 재시도 대상이다
const AUTH_SKIP_PATHS = ['/api/v1/auth/login', '/api/v1/auth/refresh', '/api/v1/auth/logout']

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

apiClient.interceptors.response.use(
  (response) => {
    onRequestSucceeded()
    return response
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableConfig | undefined
    const status = error.response?.status
    const url = originalRequest?.url ?? ''

    const isAuthSkipPath = AUTH_SKIP_PATHS.includes(url)

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthSkipPath) {
      originalRequest._retry = true
      const newToken = await refreshAccessTokenSingleFlight()
      if (newToken) {
        originalRequest.headers.Authorization = `Bearer ${newToken}`
        return apiClient(originalRequest)
      }
    }

    return Promise.reject(normalizeApiError(error))
  },
)
