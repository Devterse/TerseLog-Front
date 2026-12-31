import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { authApi } from '@/api/auth'
import { bindAuthHandlers } from '@/api/client'
import { oauthApi } from '@/api/oauth'
import { userApi } from '@/api/user'
import type {
  BoardResponse,
  LoginRequest,
  OAuthLoginRequest,
  OAuthLoginResponse,
  OAuthProvider,
  OAuthSignupRequest,
  UserResponse,
} from '@/types/api'
import { ApiError } from '@/utils/error'
import { latestCall } from '@/utils/latestCall'

// 이 상태 코드로 /users/me가 실패하면 세션이 더는 유효하지 않다(401 토큰 무효, 403 접근 거부, 404 탈퇴·없는 회원)
const SESSION_INVALID_STATUSES = [401, 403, 404]

export const useAuthStore = defineStore('auth', () => {
  const accessToken = ref<string | null>(null)
  const user = ref<UserResponse | null>(null)
  // 로그인 여부가 확정됐는지. 서버 장애로 세션을 복원하지 못했으면 false로 남고 다시 시도한다
  const initialized = ref(false)
  // 복원을 한 번이라도 시도했는지
  const restoreAttempted = ref(false)
  let initPromise: Promise<void> | null = null
  // 로그인·로그아웃하는 동안에는 복원을 시작하지 않는다(늦게 온 복원 결과가 덮어쓰지 않게)
  let changingSession = false

  const isAuthenticated = computed(() => Boolean(accessToken.value && user.value))
  const isAdmin = computed(() => user.value?.roles.includes('ADMIN') ?? false)

  function clearSession() {
    accessToken.value = null
    user.value = null
  }

  function setAccessToken(token: string) {
    accessToken.value = token
  }

  // API 클라이언트에 인증 상태 핸들러 연결
  bindAuthHandlers({
    getAccessToken: () => accessToken.value,
    setAccessToken,
    clearSession,
    // 복원에 실패한 뒤 다른 요청이 성공했으면 서버가 돌아온 것이므로 다시 복원한다
    requestSucceeded: () => {
      if (restoreAttempted.value && !initialized.value) void initialize()
    },
  })

  // 정보 변경 전에 보낸 조회의 응답이 늦게 와도 최신 user를 예전 값으로 되돌리지 않는다(마지막 호출만 반영)
  const nextFetchMe = latestCall()

  // 네트워크 오류·5xx처럼 일시적인 실패는 세션을 유지하고 null을 돌려준다
  async function fetchMe(): Promise<UserResponse | null> {
    if (!accessToken.value) {
      user.value = null
      return null
    }
    const isLatest = nextFetchMe()
    try {
      const res = await userApi.getMe()
      if (isLatest()) user.value = res.data
      return res.data
    } catch (err) {
      if (err instanceof ApiError && SESSION_INVALID_STATUSES.includes(err.status)) {
        clearSession()
      }
      return null
    }
  }

  // refresh 쿠키로 세션을 복원한다. 실패해도 예외를 던지지 않는다
  async function initialize(): Promise<void> {
    if (initialized.value || changingSession) return
    if (initPromise) return initPromise

    initPromise = restoreSession().finally(() => {
      restoreAttempted.value = true
      initPromise = null
    })

    return initPromise
  }

  async function restoreSession(): Promise<void> {
    // 지난번에 토큰은 받고 회원 조회만 실패했으면 회원 조회부터 다시 한다
    if (!accessToken.value) {
      try {
        await authApi.refresh()
      } catch {
        return
      }
    }
    if (accessToken.value) await fetchMe()
    // 토큰만 남았으면 회원 조회가 일시적으로 실패한 것이다
    initialized.value = !accessToken.value || Boolean(user.value)
  }

  // 진행 중인 복원이 끝난 뒤 로그인·로그아웃한다. 겹치면 늦게 온 refresh 응답이 토큰과 쿠키를 덮어쓴다
  async function changeSession<T>(change: () => Promise<T>): Promise<T> {
    changingSession = true
    try {
      await initPromise
      return await change()
    } finally {
      changingSession = false
    }
  }

  // 받은 토큰으로 회원 정보까지 불러와 로그인 상태로 만든다
  async function openSession(token: string): Promise<UserResponse> {
    accessToken.value = token
    const me = await fetchMe()
    if (!me) {
      clearSession()
      throw new Error('로그인 후 사용자 정보를 불러오지 못했습니다.')
    }
    initialized.value = true
    return me
  }

  function login(payload: LoginRequest): Promise<UserResponse> {
    return changeSession(async () => openSession((await authApi.login(payload)).data.accessToken))
  }

  // 구글·GitHub에서 돌아온 뒤의 로그인. 처음 온 사람이면 로그인하지 않고 signupToken을 돌려준다
  function loginWithOAuth(provider: OAuthProvider, payload: OAuthLoginRequest): Promise<OAuthLoginResponse> {
    return changeSession(async () => {
      const { data } = await oauthApi.login(provider, payload)
      if (data.accessToken) await openSession(data.accessToken)
      return data
    })
  }

  function signupWithOAuth(payload: OAuthSignupRequest): Promise<UserResponse> {
    return changeSession(async () => openSession((await oauthApi.signup(payload)).data.accessToken))
  }

  // 실패하면 refresh 쿠키가 남아 새로고침 때 다시 로그인되므로, 다시 시도할 수 있게 세션을 유지한다
  function logout(): Promise<void> {
    return changeSession(async () => {
      await authApi.logout()
      clearSession()
      initialized.value = true
    })
  }

  // 실패하면 다른 기기의 세션이 남아 있으므로, 다시 시도할 수 있게 이 기기의 세션도 유지한다
  async function logoutAll(): Promise<void> {
    await authApi.logoutAll()
    clearSession()
  }

  function canWriteToBoard(board: BoardResponse | null | undefined): boolean {
    if (!board || !isAuthenticated.value) return false
    return board.writePermission === 'USER' || isAdmin.value
  }

  function canManageResource(authorId: number | null | undefined): boolean {
    if (!isAuthenticated.value || !user.value) return false
    if (isAdmin.value) return true
    return authorId != null && user.value.id === authorId
  }

  return {
    accessToken,
    user,
    initialized,
    restoreAttempted,
    isAuthenticated,
    isAdmin,
    initialize,
    fetchMe,
    login,
    loginWithOAuth,
    signupWithOAuth,
    logout,
    logoutAll,
    clearSession,
    canWriteToBoard,
    canManageResource,
  }
})
