import { oauthApi } from '@/api/oauth'
import type { OAuthProvider } from '@/types/api'
import { safeRedirect } from '@/utils/safeRedirect'

export const OAUTH_PROVIDER_LABEL: Record<OAuthProvider, string> = { GOOGLE: '구글', GITHUB: 'GitHub' }

// 구글·GitHub 화면에 다녀오는 동안 무엇을 하던 중인지 이 탭에만 기억한다(개인정보·토큰은 넣지 않는다)
const STORAGE_KEY = 'terselog-oauth'

export interface OAuthIntent {
  purpose: 'login' | 'withdraw'
  redirect: string // 로그인한 뒤 돌아갈 경로
}

const DEFAULT_INTENT: OAuthIntent = { purpose: 'login', redirect: '/' }

// 제공자의 화면으로 보낸다. 성공하면 이 페이지를 떠난다
export async function goToProvider(provider: OAuthProvider, intent: OAuthIntent): Promise<void> {
  const res =
    intent.purpose === 'withdraw' ? await oauthApi.startWithdraw(provider) : await oauthApi.startLogin(provider)
  const url = res.data.authorizationUrl
  if (!/^https?:\/\//.test(url)) throw new Error('이동할 주소가 올바르지 않습니다.')
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(intent))
  window.location.assign(url)
}

// 돌아온 뒤 한 번만 읽는다. 기록이 없거나 깨졌으면 로그인으로 본다(실제 용도는 서버가 state로 확인한다)
export function takeOAuthIntent(): OAuthIntent {
  const raw = sessionStorage.getItem(STORAGE_KEY)
  sessionStorage.removeItem(STORAGE_KEY)
  if (!raw) return DEFAULT_INTENT
  try {
    const saved = JSON.parse(raw) as Partial<OAuthIntent>
    return {
      purpose: saved.purpose === 'withdraw' ? 'withdraw' : 'login',
      redirect: safeRedirect(saved.redirect),
    }
  } catch {
    return DEFAULT_INTENT
  }
}

// 콜백 경로의 provider('google')를 API 값으로 바꾼다
export function parseOAuthProvider(value: unknown): OAuthProvider | null {
  const name = typeof value === 'string' ? value.toUpperCase() : ''
  return name in OAUTH_PROVIDER_LABEL ? (name as OAuthProvider) : null
}
