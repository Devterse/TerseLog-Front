import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { apiClient, rawClient } from '@/api/client'
import type { ResponseDto, UserResponse } from '@/types/api'

export interface FakeRequest {
  method: string
  url: string
  params: Record<string, unknown>
  body: unknown
  authorization: string | undefined
}

interface FakeReply {
  status?: number
  code?: string
  message?: string
  data?: unknown
  traceId?: string | null
}

type Handler = (req: FakeRequest) => FakeReply | Promise<FakeReply>

// 재시도가 무한 반복되는 버그에서 테스트가 멈추지 않고 실패하게 하는 상한
const MAX_REQUESTS = 50

// 백엔드 대신 응답하는 가짜 서버. axios의 전송 단계(adapter)만 바꾸므로 인터셉터·API 모듈·스토어는 실제 코드가 실행된다.
// 등록하지 않은 요청은 실패시켜, 예상하지 못한 호출을 놓치지 않게 한다
export function createFakeApi(clients = { apiClient, rawClient }) {
  const requests: FakeRequest[] = []
  const handlers = new Map<string, Handler>()

  async function adapter(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
    const req: FakeRequest = {
      method: (config.method ?? 'get').toUpperCase(),
      url: config.url ?? '',
      params: config.params ?? {},
      body: typeof config.data === 'string' ? JSON.parse(config.data) : config.data,
      authorization: config.headers.get('Authorization')?.toString(),
    }
    requests.push(req)
    if (requests.length > MAX_REQUESTS) throw new Error('요청이 너무 많습니다(무한 반복 의심)')

    const handler = handlers.get(`${req.method} ${req.url}`)
    if (!handler) throw new Error(`가짜 응답이 없는 요청: ${req.method} ${req.url}`)

    const { status = 200, code = '0000', message = 'ok', data = null, traceId = null } = await handler(req)
    const body: ResponseDto<unknown> = { success: status < 400, status, code, message, data, traceId }
    const response: AxiosResponse = { data: body, status, statusText: '', headers: {}, config }
    if (status >= 400) {
      throw new AxiosError(message, undefined, config, null, response)
    }
    return response
  }

  clients.apiClient.defaults.adapter = adapter
  clients.rawClient.defaults.adapter = adapter

  return {
    requests,
    // route 예: 'GET /api/v1/users/me'
    on(route: string, handler: Handler) {
      handlers.set(route, handler)
    },
    count(route: string) {
      return requests.filter((r) => `${r.method} ${r.url}` === route).length
    },
  }
}

// 원하는 시점에 끝낼 수 있는 Promise(늦게 도착하는 응답 재현용)
export function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

export function makeUser(overrides: Partial<UserResponse> = {}): UserResponse {
  return {
    id: 1,
    username: 'tester',
    nickname: '테스터',
    email: 'tester@example.com',
    emailVerified: true,
    roles: ['USER'],
    ...overrides,
  }
}
