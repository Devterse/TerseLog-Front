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

// 토큰을 미리 갱신하지도, 401에 갱신해 재시도하지도 않는 공개 경로. /logout-all은 로그인이 필요한 API라 갱신 대상이다
const AUTH_SKIP_PATHS = ['/api/v1/auth/login', '/api/v1/auth/refresh', '/api/v1/auth/logout']

// 만료되기 이만큼 전부터 미리 갱신한다
const REFRESH_MARGIN_MS = 30_000

// 지금 토큰을 언제 갱신할지. 기기 시계가 서버와 다를 수 있어 만료 시각이 아니라 처음 쓴 때부터의 수명으로 센다
let refreshPlan = { token: '', at: Infinity }

function shouldRefreshSoon(token: string): boolean {
  if (refreshPlan.token !== token) {
    refreshPlan = { token, at: Date.now() + readLifetimeMs(token) - REFRESH_MARGIN_MS }
  }
  return Date.now() >= refreshPlan.at
}

function readLifetimeMs(token: string): number {
  try {
    const { iat, exp } = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return Number.isFinite(exp - iat) ? (exp - iat) * 1000 : Infinity
  } catch {
    return Infinity // 읽을 수 없으면 미리 갱신하지 않고 401을 받았을 때 갱신한다
  }
}

// 공개 조회는 만료된 토큰에 401이 아니라 비로그인 응답을 준다(본인의 나만 보기 글이 404가 된다). 그래서 만료 전에 갱신한다
async function refreshIfExpiring() {
  const token = accessTokenGetter()
  if (!token || !shouldRefreshSoon(token)) return
  try {
    await refreshAccessTokenSingleFlight()
  } catch {
    // 일시적인 실패면 지금 토큰으로 그대로 보낸다
  }
}

apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  if (!AUTH_SKIP_PATHS.includes(config.url ?? '')) await refreshIfExpiring()
  const token = accessTokenGetter()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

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
