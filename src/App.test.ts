import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeApi, deferred, makeUser } from '@/test/fakeApi'

vi.mock('@/views/HomeView.vue', () => ({ default: { render: () => '메인 화면' } }))
vi.mock('@/views/LoginView.vue', () => ({ default: { render: () => '로그인 화면' } }))
vi.mock('@/views/PostDetailView.vue', () => ({ default: { render: () => '글 화면' } }))

const LOADING = '불러오는 중...'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  vi.stubGlobal('scrollTo', () => {})
  // 라우터·스토어·API 클라이언트는 모듈에 상태가 있어 테스트마다 새로 불러온다
  vi.resetModules()
})

afterEach(() => {
  vi.useRealTimers()
})

// 페이지를 새로 연 상황. 세션 복원(refresh) 응답은 테스트가 원하는 때에 준다
async function open(path = '/') {
  window.history.replaceState(null, '', path)
  const pinia = createPinia()
  setActivePinia(pinia)
  const api = createFakeApi(await import('@/api/client'))
  const refresh = deferred<object>()
  api.on('POST /api/v1/auth/refresh', () => refresh.promise)
  api.on('GET /api/v1/users/me', () => ({ data: makeUser() }))
  api.on('GET /api/v1/boards', () => ({ data: [] }))
  const { default: router } = await import('@/router')
  const { default: App } = await import('@/App.vue')
  const app = mount(App, { global: { plugins: [pinia, router] } })
  await flushPromises()

  async function reply(response: object) {
    refresh.resolve(response)
    await router.isReady()
    await flushPromises()
  }
  async function wait(ms: number) {
    await vi.advanceTimersByTimeAsync(ms)
  }
  return { app, api, reply, wait }
}

// 왼쪽 사이드바나 휴대폰의 위쪽 줄
const hasMenu = (app: VueWrapper) => app.find('aside, header').exists()

describe('페이지를 새로 열 때', () => {
  it('세션 복원이 늦으면 본문에 불러오는 중을 보여주고, 끝나면 화면으로 바꾼다', async () => {
    const { app, reply, wait } = await open()

    await wait(1000)
    expect(app.get('main').text()).toBe(LOADING)

    await reply({ data: { accessToken: 'token' } })
    expect(app.get('main').text()).toBe('메인 화면')
  })

  it('바로 끝나면 불러오는 중을 보여주지 않는다', async () => {
    const { app, reply, wait } = await open()

    await wait(100)
    expect(app.text()).not.toContain(LOADING)

    await reply({ data: { accessToken: 'token' } })
    await wait(1000)
    expect(app.get('main').text()).toBe('메인 화면')
  })

  it('로그인하지 않았으면 메뉴 없이 로그인 화면만 보여준다', async () => {
    const { app, reply } = await open()

    await reply({ status: 401 })

    expect(app.get('main').text()).toBe('로그인 화면')
    expect(hasMenu(app)).toBe(false)
  })

  it('첫 화면이 정해지기 전에는 메뉴를 보여주지 않고, 로그인한 사람에게는 화면과 함께 보여준다', async () => {
    const { app, reply } = await open()
    expect(hasMenu(app)).toBe(false)

    await reply({ data: { accessToken: 'token' } })

    expect(app.get('aside').text()).toContain('테스터')
  })

  it.each(['/signup', '/password-reset', '/verify-email'])('%s에도 메뉴가 없다', async (path) => {
    const { app, reply } = await open(path)

    await reply({ status: 401 })

    expect(app.get('main').text()).not.toBe('')
    expect(hasMenu(app)).toBe(false)
  })

  it.each([401, 503])('글 링크로 오면 로그인하지 않아도(%i) 글과 로그인 버튼이 있는 메뉴를 보여준다', async (status) => {
    const { app, reply } = await open('/posts/1')

    await reply({ status })

    expect(app.get('main').text()).toBe('글 화면')
    expect(app.get('aside').text()).toContain('로그인')
  })

  it('로그아웃하면 메뉴 없는 로그인 화면으로 간다', async () => {
    const { app, api, reply } = await open('/posts/1')
    api.on('POST /api/v1/auth/logout', () => ({ data: null }))
    await reply({ data: { accessToken: 'token' } })

    await app.get('aside [aria-label="내 메뉴"]').trigger('click')
    await app.findAll('aside button').find((b) => b.text() === '로그아웃')!.trigger('click')
    await flushPromises()

    expect(app.get('main').text()).toBe('로그인 화면')
    expect(hasMenu(app)).toBe(false)
  })
})
