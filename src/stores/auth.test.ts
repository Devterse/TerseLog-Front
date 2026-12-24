import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAuthStore } from '@/stores/auth'
import { createFakeApi, deferred, makeUser } from '@/test/fakeApi'

const ME = 'GET /api/v1/users/me'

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
