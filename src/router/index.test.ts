import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Role } from '@/types/api'
import { createFakeApi, deferred, makeUser } from '@/test/fakeApi'

type Visitor = '비로그인' | Role

// 가드만 확인한다. 화면 컴포넌트는 불러오지 않는다
vi.mock('@/views/HomeView.vue', () => ({ default: {} }))
vi.mock('@/views/BoardView.vue', () => ({ default: {} }))
vi.mock('@/views/PostDetailView.vue', () => ({ default: {} }))
vi.mock('@/views/PostEditorView.vue', () => ({ default: {} }))
vi.mock('@/views/LoginView.vue', () => ({ default: {} }))
vi.mock('@/views/SignupView.vue', () => ({ default: {} }))
vi.mock('@/views/AdminView.vue', () => ({ default: {} }))

beforeEach(() => {
  vi.stubGlobal('scrollTo', () => {})
  window.history.replaceState(null, '', '/')
  // 라우터·스토어·API 클라이언트는 모듈에 상태가 있어 테스트마다 새로 불러온다
  vi.resetModules()
})

// 새 탭에서 주소를 바로 연 상황: 첫 이동 때 refresh 쿠키로 세션을 복구한다
// refreshReply: refresh 응답을 바꿀 때(서버 장애 등)
async function open(path: string, visitor: Visitor, refreshReply?: object) {
  setActivePinia(createPinia())
  const api = createFakeApi(await import('@/api/client'))
  api.on('POST /api/v1/auth/refresh', () =>
    refreshReply ?? (visitor === '비로그인' ? { status: 401 } : { data: { accessToken: 'token' } }),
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
    ['/', '비로그인', '/login'],
    ['/?page=2', '비로그인', '/login?redirect=/?page=2'],
    ['/settings', '비로그인', '/login?redirect=/settings'],
    ['/boards/1/write', '비로그인', '/login?redirect=/boards/1/write'],
    ['/posts/1/edit', '비로그인', '/login?redirect=/posts/1/edit'],
    ['/admin', '비로그인', '/login?redirect=/admin'],
    ['/login', '비로그인', '/login'],
    ['/signup', '비로그인', '/signup'],
    ['/boards/1', '비로그인', '/boards/1'],
    ['/posts/1', '비로그인', '/posts/1'],

    ['/', 'USER', '/'],
    ['/settings', 'USER', '/'],
    ['/boards/1/write', 'USER', '/boards/1/write'],
    ['/admin', 'USER', '/'],
    ['/login', 'USER', '/'],
    ['/signup', 'USER', '/'],

    ['/admin', 'ADMIN', '/admin'],
    ['/settings', 'ADMIN', '/'],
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

  it('복원을 다시 시도하는 동안에도 공개 화면은 바로 열린다', async () => {
    const { router, api } = await open('/settings', '비로그인', { status: 503 })
    api.on('POST /api/v1/auth/refresh', () => deferred<object>().promise)

    await router.push('/boards/1')

    expect(router.currentRoute.value.path).toBe('/boards/1')
    expect(api.count('POST /api/v1/auth/refresh')).toBe(2)
  })

  it('서버가 복구된 뒤 로그인이 필요한 화면으로 가면 세션을 복원해 바로 들어간다', async () => {
    const { router, api } = await open('/boards/1', 'USER', { status: 503 })
    api.on('POST /api/v1/auth/refresh', () => ({ data: { accessToken: 'token' } }))

    await router.push('/drafts')

    expect(router.currentRoute.value.path).toBe('/drafts')
  })

  it('설정 주소로 오면 메인페이지 위에 설정 창을 열고, 다른 화면으로 가면 닫는다', async () => {
    const { router } = await open('/settings', 'USER')
    const { useSettingsStore } = await import('@/stores/settings')
    expect(useSettingsStore().isOpen).toBe(true)

    await router.push('/boards/1')
    expect(useSettingsStore().isOpen).toBe(false)

    await router.push('/')
    await router.push('/settings')
    expect(useSettingsStore().isOpen).toBe(true)
  })

  it('로그인하지 않고 설정 주소로 오면 로그인 화면에 설정 창을 열지 않는다', async () => {
    await open('/settings', '비로그인')
    const { useSettingsStore } = await import('@/stores/settings')

    expect(useSettingsStore().isOpen).toBe(false)
  })
})
