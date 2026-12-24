import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api as http, bindAuthHandlers } from '@/api/client'
import { createFakeApi, deferred } from '@/test/fakeApi'

const REFRESH = 'POST /api/v1/auth/refresh'

let server: ReturnType<typeof createFakeApi>
let token: string | null
const clearSession = vi.fn()

beforeEach(() => {
  server = createFakeApi()
  token = 'expired'
  clearSession.mockReset().mockImplementation(() => {
    token = null
  })
  bindAuthHandlers({
    getAccessToken: () => token,
    setAccessToken: (next) => {
      token = next
    },
    clearSession,
  })
})

// 새 토큰일 때만 성공하는 보호된 API
function protect(route: string) {
  server.on(route, (req) =>
    req.authorization === 'Bearer fresh' ? { data: route } : { status: 401 },
  )
}

describe('401 자동 갱신', () => {
  it('토큰을 갱신한 뒤 새 토큰으로 원래 요청을 재시도한다', async () => {
    protect('GET /a')
    server.on(REFRESH, () => ({ data: { accessToken: 'fresh' } }))

    const res = await http.get('/a')

    expect(res.data).toBe('GET /a')
    expect(server.requests.map((r) => r.authorization)).toEqual([
      'Bearer expired',
      undefined,
      'Bearer fresh',
    ])
  })

  it('동시에 여러 요청이 401이어도 갱신은 한 번만 한다', async () => {
    protect('GET /a')
    protect('GET /b')
    protect('GET /c')
    const refresh = deferred<object>()
    server.on(REFRESH, () => refresh.promise)

    const all = Promise.all([http.get('/a'), http.get('/b'), http.get('/c')])
    await vi.waitFor(() => expect(server.count(REFRESH)).toBe(1))
    refresh.resolve({ data: { accessToken: 'fresh' } })
    const results = await all

    expect(results.map((r) => r.data)).toEqual(['GET /a', 'GET /b', 'GET /c'])
    expect(server.count(REFRESH)).toBe(1)
  })

  it('갱신한 뒤에도 401이면 한 번만 재시도하고 오류를 돌려준다', async () => {
    server.on('GET /a', () => ({ status: 401 }))
    server.on(REFRESH, () => ({ data: { accessToken: 'fresh' } }))

    await expect(http.get('/a')).rejects.toMatchObject({ status: 401 })

    expect(server.count('GET /a')).toBe(2)
    expect(server.count(REFRESH)).toBe(1)
  })

  it('갱신에 실패하면 세션을 정리하고 재시도하지 않는다', async () => {
    server.on('GET /a', () => ({ status: 401 }))
    server.on(REFRESH, () => ({ status: 401 }))

    await expect(http.get('/a')).rejects.toMatchObject({ status: 401 })

    expect(clearSession).toHaveBeenCalledOnce()
    expect(server.count('GET /a')).toBe(1)
  })

  it('서버 장애로 갱신하지 못하면 세션을 유지하고 그 오류를 돌려준다', async () => {
    protect('GET /a')
    server.on(REFRESH, () => ({ status: 503, message: '점검 중' }))

    await expect(http.get('/a')).rejects.toMatchObject({ status: 503, message: '점검 중' })
    expect(clearSession).not.toHaveBeenCalled()

    server.on(REFRESH, () => ({ data: { accessToken: 'fresh' } }))
    await expect(http.get('/a')).resolves.toMatchObject({ data: 'GET /a' })
  })

  it('갱신이 끝난 뒤 다시 만료되면 새로 갱신한다', async () => {
    protect('GET /a')
    server.on(REFRESH, () => ({ data: { accessToken: 'fresh' } }))

    await http.get('/a')
    token = 'expired'
    await http.get('/a')

    expect(server.count(REFRESH)).toBe(2)
  })

  it('401이 아닌 오류에는 갱신하지 않는다', async () => {
    server.on('GET /a', () => ({ status: 403, code: 'forbidden' }))

    await expect(http.get('/a')).rejects.toMatchObject({ status: 403, code: 'forbidden' })

    expect(server.count(REFRESH)).toBe(0)
  })

  it.each(['/api/v1/auth/login', '/api/v1/auth/logout'])('%s의 401에는 갱신하지 않는다', async (url) => {
    server.on(`POST ${url}`, () => ({ status: 401 }))

    await expect(http.post(url)).rejects.toMatchObject({ status: 401 })

    expect(server.count(REFRESH)).toBe(0)
  })

  it('로그인이 필요한 /logout-all은 갱신한 뒤 재시도한다', async () => {
    protect('POST /api/v1/auth/logout-all')
    server.on(REFRESH, () => ({ data: { accessToken: 'fresh' } }))

    await http.post('/api/v1/auth/logout-all')

    expect(server.count('POST /api/v1/auth/logout-all')).toBe(2)
  })
})
