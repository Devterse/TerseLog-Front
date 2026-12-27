import { api } from '@/api/client'
import type {
  AuthResponse,
  OAuthLoginRequest,
  OAuthLoginResponse,
  OAuthProvider,
  OAuthSignupRequest,
  OAuthStartResponse,
  ResponseDto,
} from '@/types/api'

const BASE = '/api/v1/auth/oauth'

// 경로에는 소문자로 쓴다
const providerPath = (provider: OAuthProvider) => `${BASE}/${provider.toLowerCase()}`

export const oauthApi = {
  // 서버에 키가 설정된 제공자
  getProviders(): Promise<ResponseDto<OAuthProvider[]>> {
    return api.get<OAuthProvider[]>(`${BASE}/providers`)
  },

  // 내 계정에 연결된 제공자
  getLinkedProviders(): Promise<ResponseDto<OAuthProvider[]>> {
    return api.get<OAuthProvider[]>(`${BASE}/accounts`)
  },

  startLogin(provider: OAuthProvider): Promise<ResponseDto<OAuthStartResponse>> {
    return api.post<OAuthStartResponse>(`${providerPath(provider)}/start`)
  },

  login(provider: OAuthProvider, payload: OAuthLoginRequest): Promise<ResponseDto<OAuthLoginResponse>> {
    return api.post<OAuthLoginResponse>(`${providerPath(provider)}/login`, payload)
  },

  signup(payload: OAuthSignupRequest): Promise<ResponseDto<AuthResponse>> {
    return api.post<AuthResponse>(`${BASE}/signup`, payload)
  },

  startWithdraw(provider: OAuthProvider): Promise<ResponseDto<OAuthStartResponse>> {
    return api.post<OAuthStartResponse>(`${providerPath(provider)}/withdraw/start`)
  },

  withdraw(provider: OAuthProvider, payload: OAuthLoginRequest): Promise<ResponseDto<void>> {
    return api.post<void>(`${providerPath(provider)}/withdraw`, payload)
  },
}
