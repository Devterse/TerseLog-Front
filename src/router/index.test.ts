import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Role } from '@/types/api'
import { createFakeApi, makeUser } from '@/test/fakeApi'

type Visitor = '비로그인' | Role

// 가드만 확인한다. 화면 컴포넌트는 불러오지 않는다
vi.mock('@/views/BoardView.vue', () => ({ default: {} }))
vi.mock('@/views/PostEditorView.vue', () => ({ default: {} }))
vi.mock('@/views/LoginView.vue', () => ({ default: {} }))
vi.mock('@/views/SignupView.vue', () => ({ default: {} }))
vi.mock('@/views/SettingsView.vue', () => ({ default: {} }))
vi.mock('@/views/AdminView.vue', () => ({ default: {} }))

beforeEach(() => {
  vi.stubGlobal('scrollTo', () => {})
  window.history.replaceState(null, '', '/')
  // 라우터·스토어·API 클라이언트는 모듈에 상태가 있어 테스트마다 새로 불러온다
  vi.resetModules()
})

// 새 탭에서 주소를 바로 연 상황: 첫 이동 때 refresh 쿠키로 세션을 복구한다
async function open(path: string, visitor: Visitor) {
  setActivePinia(createPinia())
  const api = createFakeApi(await import('@/api/client'))
  api.on('POST /api/v1/auth/refresh', () =>
    visitor === '비로그인' ? { status: 401 } : { data: { accessToken: 'token' } },
  )
  api.on('GET /api/v1/users/me', () => ({
    data: makeUser({ roles: visitor === 'ADMIN' ? ['USER', 'ADMIN'] : ['USER'] }),
  }))
  const { default: router } = await import('@/router')
  await router.push(path)
  return { router, api }
}

describe('라우터 가드', () => {
  it.each<[path: string, visitor: Visitor, expected: string]>([
    ['/settings', '비로그인', '/login?redirect=/settings'],
    ['/boards/1/write', '비로그인', '/login?redirect=/boards/1/write'],
    ['/posts/1/edit', '비로그인', '/login?redirect=/posts/1/edit'],
    ['/admin', '비로그인', '/login?redirect=/admin'],
    ['/login', '비로그인', '/login'],
    ['/signup', '비로그인', '/signup'],
    ['/boards/1', '비로그인', '/boards/1'],

    ['/settings', 'USER', '/settings'],
    ['/boards/1/write', 'USER', '/boards/1/write'],
    ['/admin', 'USER', '/'],
    ['/login', 'USER', '/'],
    ['/signup', 'USER', '/'],

    ['/admin', 'ADMIN', '/admin'],
    ['/settings', 'ADMIN', '/settings'],
    ['/login', 'ADMIN', '/'],
  ])('%s에 %s(으)로 들어가면 %s', async (path, visitor, expected) => {
    const { router } = await open(path, visitor)

    expect(decodeURIComponent(router.currentRoute.value.fullPath)).toBe(expected)
  })

  it('로그인 뒤 돌아올 수 있게 쿼리까지 redirect에 남긴다', async () => {
    const { router } = await open('/settings?tab=a', '비로그인')

    expect(router.currentRoute.value.query.redirect).toBe('/settings?tab=a')
  })

  it('세션 복구는 처음 한 번만 한다', async () => {
    const { router, api } = await open('/settings', 'USER')

    await router.push('/boards/1')

    expect(api.count('POST /api/v1/auth/refresh')).toBe(1)
  })
})
