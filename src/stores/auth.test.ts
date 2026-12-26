import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { boardApi } from '@/api/board'
import { useAuthStore } from '@/stores/auth'
import { createFakeApi, deferred, makeUser } from '@/test/fakeApi'

const ME = 'GET /api/v1/users/me'
const REFRESH = 'POST /api/v1/auth/refresh'
const BOARDS = 'GET /api/v1/boards'

let api: ReturnType<typeof createFakeApi>
let auth: ReturnType<typeof useAuthStore>

beforeEach(() => {
  setActivePinia(createPinia())
  api = createFakeApi()
  auth = useAuthStore()
  auth.accessToken = 'token'
  auth.user = makeUser()
})

describe('fetchMe', () => {
  it('먼저 보낸 조회가 나중에 도착해도 최신 회원 정보를 되돌리지 않는다', async () => {
    const replies = [deferred<object>(), deferred<object>()]
    let call = 0
    api.on(ME, () => replies[call++].promise)

    const first = auth.fetchMe()
    const second = auth.fetchMe()
    replies[1].resolve({ data: makeUser({ nickname: '최신' }) })
    await second
    replies[0].resolve({ data: makeUser({ nickname: '예전' }) })
    await first

    expect(auth.user?.nickname).toBe('최신')
  })

  it('서버 장애(5xx)에는 세션을 유지한다', async () => {
    api.on(ME, () => ({ status: 500 }))

    await auth.fetchMe()

    expect(auth.isAuthenticated).toBe(true)
  })

  it('탈퇴한 회원(404)이면 세션을 정리한다', async () => {
    api.on(ME, () => ({ status: 404 }))

    await auth.fetchMe()

    expect(auth.isAuthenticated).toBe(false)
  })
})

describe('logoutAll', () => {
  it('실패하면 다시 시도할 수 있게 세션을 유지한다', async () => {
    api.on('POST /api/v1/auth/logout-all', () => ({ status: 500 }))

    await expect(auth.logoutAll()).rejects.toThrow()

    expect(auth.isAuthenticated).toBe(true)
  })

  it('성공하면 세션을 정리한다', async () => {
    api.on('POST /api/v1/auth/logout-all', () => ({}))

    await auth.logoutAll()

    expect(auth.isAuthenticated).toBe(false)
  })
})

describe('세션 복원', () => {
  // 새 탭을 연 상황: 메모리에 토큰이 없고 refresh 쿠키만 있다
  beforeEach(() => {
    auth.clearSession()
    api.on(BOARDS, () => ({ data: [] }))
    api.on(ME, () => ({ data: makeUser() }))
  })

  function serverUp() {
    api.on(REFRESH, () => ({ data: { accessToken: 'fresh' } }))
  }

  it('서버 장애로 복원하지 못했으면, 이후 다른 요청이 성공할 때 다시 복원한다', async () => {
    api.on(REFRESH, () => ({ status: 503 }))
    await auth.initialize()
    expect(auth.isAuthenticated).toBe(false)

    serverUp()
    await boardApi.getList()

    await vi.waitFor(() => expect(auth.isAuthenticated).toBe(true))
    expect(api.count(REFRESH)).toBe(2)
  })

  it('서버에 연결하지 못했을 때도 다시 복원한다', async () => {
    api.on(REFRESH, () => Promise.reject(new Error('Network Error')))
    await auth.initialize()

    serverUp()
    await auth.initialize()

    expect(auth.isAuthenticated).toBe(true)
  })

  it('세션이 없으면(401) 비로그인으로 확정하고 다시 요청하지 않는다', async () => {
    api.on(REFRESH, () => ({ status: 401 }))
    await auth.initialize()

    await boardApi.getList()
    await auth.initialize()

    expect(auth.isAuthenticated).toBe(false)
    expect(api.count(REFRESH)).toBe(1)
  })

  it('회원 조회만 실패했으면 토큰을 다시 갱신하지 않고 회원만 조회한다', async () => {
    serverUp()
    api.on(ME, () => ({ status: 500 }))
    await auth.initialize()

    api.on(ME, () => ({ data: makeUser() }))
    await auth.initialize()

    expect(auth.isAuthenticated).toBe(true)
    expect(api.count(REFRESH)).toBe(1)
  })

  it('장애가 계속되면 성공한 요청마다 한 번만 시도한다', async () => {
    api.on(REFRESH, () => ({ status: 503 }))
    await auth.initialize()

    await boardApi.getList()
    await vi.waitFor(() => expect(api.count(REFRESH)).toBe(2))
    await auth.initialize() // 진행 중인 복원이 끝나기를 기다린다

    expect(api.count(REFRESH)).toBe(2)
  })

  it('여러 요청이 함께 성공해도 갱신은 한 번만 보낸다', async () => {
    api.on(REFRESH, () => ({ status: 503 }))
    await auth.initialize()
    const refresh = deferred<object>()
    api.on(REFRESH, () => refresh.promise)

    await Promise.all([boardApi.getList(), boardApi.getList(), boardApi.getList()])
    refresh.resolve({ data: { accessToken: 'fresh' } })

    await vi.waitFor(() => expect(auth.isAuthenticated).toBe(true))
    expect(api.count(REFRESH)).toBe(2)
  })

  it('복원 중에 직접 로그인하면 복원이 끝난 뒤 로그인하고, 그 결과를 유지한다', async () => {
    const refresh = deferred<object>()
    api.on(REFRESH, () => refresh.promise)
    api.on('POST /api/v1/auth/login', () => ({ data: { accessToken: 'login-token' } }))
    api.on(ME, (req) => ({
      data: makeUser({ nickname: req.authorization === 'Bearer login-token' ? '직접 로그인' : '복원' }),
    }))
    const restoring = auth.initialize()

    const login = auth.login({ email: 'tester@example.com', password: 'pw' })
    refresh.resolve({ data: { accessToken: 'fresh' } })
    await Promise.all([restoring, login])

    expect(auth.accessToken).toBe('login-token')
    expect(auth.user?.nickname).toBe('직접 로그인')
    expect(api.requests.map((r) => r.url).indexOf('/api/v1/auth/login')).toBeGreaterThan(
      api.requests.map((r) => r.url).indexOf('/api/v1/auth/refresh'),
    )
  })

  it('복원하지 못한 상태에서 직접 로그인하면 더는 복원하지 않는다', async () => {
    api.on(REFRESH, () => ({ status: 503 }))
    await auth.initialize()
    api.on('POST /api/v1/auth/login', () => ({ data: { accessToken: 'login-token' } }))

    await auth.login({ email: 'tester@example.com', password: 'pw' })
    await boardApi.getList()

    expect(auth.accessToken).toBe('login-token')
    expect(api.count(REFRESH)).toBe(1)
  })

  it('로그아웃한 뒤에는 복원하지 않는다', async () => {
    serverUp()
    api.on(ME, () => ({ status: 500 }))
    await auth.initialize()
    api.on('POST /api/v1/auth/logout', () => ({}))

    await auth.logout()
    await boardApi.getList()

    expect(auth.accessToken).toBeNull()
    expect(api.count(REFRESH)).toBe(1)
  })
})
