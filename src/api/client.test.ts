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

describe('곧 만료될 토큰', () => {
  const LIFETIME_MS = 10 * 60 * 1000

  // 서버가 발급하는 토큰처럼 발급·만료 시각이 든 토큰. 이 기기의 시계와 서버의 시계는 다를 수 있다
  function issueToken(serverNow = Date.now()) {
    const iat = Math.floor(serverNow / 1000)
    return `h.${btoa(JSON.stringify({ iat, exp: iat + LIFETIME_MS / 1000 }))}.s`
  }

  beforeEach(() => {
    vi.useFakeTimers()
    return () => vi.useRealTimers()
  })

  // 공개 조회는 만료된 토큰에 401이 아니라 비로그인 응답을 준다. 그러면 본인의 나만 보기 글이 없는 글로 보인다
  it('만료되기 전에 갱신해, 공개 조회도 로그인한 회원으로 보낸다', async () => {
    token = issueToken()
    server.on(REFRESH, () => ({ data: { accessToken: 'fresh' } }))
    server.on('GET /secret', (req) => (req.authorization === 'Bearer fresh' ? { data: 'mine' } : { status: 404 }))
    server.on('GET /warmup', () => ({}))
    await http.get('/warmup')

    vi.advanceTimersByTime(LIFETIME_MS)

    expect((await http.get('/secret')).data).toBe('mine')
    expect(server.count(REFRESH)).toBe(1)
  })

  it('기기 시계가 서버와 달라도 방금 받은 토큰은 갱신하지 않는다', async () => {
    token = issueToken(Date.now() - 24 * 60 * 60 * 1000)
    server.on('GET /a', () => ({}))

    await http.get('/a')
    await http.get('/a')

    expect(server.count(REFRESH)).toBe(0)
  })

  it('갱신이 일시적으로 실패하면 세션을 지우지 않고 원래 요청을 보낸다', async () => {
    token = issueToken()
    server.on(REFRESH, () => ({ status: 503 }))
    server.on('GET /a', () => ({ data: 'ok' }))
    await http.get('/a')

    vi.advanceTimersByTime(LIFETIME_MS)

    expect((await http.get('/a')).data).toBe('ok')
    expect(clearSession).not.toHaveBeenCalled()
  })
})
