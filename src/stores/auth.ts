import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { authApi } from '@/api/auth'
import { bindAuthHandlers } from '@/api/client'
import { userApi } from '@/api/user'
import type { BoardResponse, LoginRequest, UserResponse } from '@/types/api'
import { ApiError } from '@/utils/error'
import { latestCall } from '@/utils/latestCall'

// 이 상태 코드로 /users/me가 실패하면 세션이 더는 유효하지 않다(401 토큰 무효, 403 접근 거부, 404 탈퇴·없는 회원)
const SESSION_INVALID_STATUSES = [401, 403, 404]

export const useAuthStore = defineStore('auth', () => {
  const accessToken = ref<string | null>(null)
  const user = ref<UserResponse | null>(null)
  const initialized = ref(false)
  let initPromise: Promise<void> | null = null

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

  async function initialize(): Promise<void> {
    if (initialized.value) return
    if (initPromise) return initPromise

    initPromise = (async () => {
      try {
        const token = await authApi.refresh()
        if (token) {
          accessToken.value = token
          // /users/me가 5xx·네트워크 오류면 토큰만 남는다(user=null → isAuthenticated=false라 화면은 비로그인). 일시적 장애로 보고 세션을 지우지 않으며, 다음 fetchMe(로그인·설정 진입 등)에서 user가 채워진다
          await fetchMe()
        }
      } finally {
        initialized.value = true
        initPromise = null
      }
    })()

    return initPromise
  }

  async function login(payload: LoginRequest): Promise<UserResponse> {
    const res = await authApi.login(payload)
    accessToken.value = res.data.accessToken
    const me = await fetchMe()
    if (!me) {
      clearSession()
      throw new Error('로그인 후 사용자 정보를 불러오지 못했습니다.')
    }
    return me
  }

  async function logout(): Promise<void> {
    try {
      await authApi.logout()
    } finally {
      clearSession()
    }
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
    isAuthenticated,
    isAdmin,
    initialize,
    fetchMe,
    login,
    logout,
    logoutAll,
    clearSession,
    canWriteToBoard,
    canManageResource,
  }
})
