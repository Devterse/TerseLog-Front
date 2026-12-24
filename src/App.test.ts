import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeApi, deferred, makeUser } from '@/test/fakeApi'

vi.mock('@/views/BoardView.vue', () => ({ default: { render: () => '게시판 화면' } }))

const LOADING = '불러오는 중...'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  vi.stubGlobal('scrollTo', () => {})
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  })
  window.history.replaceState(null, '', '/')
  // 라우터·스토어·API 클라이언트는 모듈에 상태가 있어 테스트마다 새로 불러온다
  vi.resetModules()
})

afterEach(() => {
  vi.useRealTimers()
})

// 페이지를 새로 연 상황. 세션 복원(refresh) 응답은 테스트가 원하는 때에 준다
async function open() {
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
  return { app, reply, wait }
}

describe('페이지를 새로 열 때', () => {
  it('세션 복원이 늦으면 본문에 불러오는 중을 보여주고, 끝나면 화면으로 바꾼다', async () => {
    const { app, reply, wait } = await open()

    await wait(1000)
    expect(app.get('main').text()).toBe(LOADING)

    await reply({ data: { accessToken: 'token' } })
    expect(app.get('main').text()).toBe('게시판 화면')
  })

  it('바로 끝나면 불러오는 중을 보여주지 않는다', async () => {
    const { app, reply, wait } = await open()

    await wait(100)
    expect(app.text()).not.toContain(LOADING)

    await reply({ data: { accessToken: 'token' } })
    await wait(1000)
    expect(app.get('main').text()).toBe('게시판 화면')
  })

  it('로그인 여부를 확인하기 전에는 헤더에 로그인 버튼을 보여주지 않는다', async () => {
    const { app, reply } = await open()
    expect(app.get('header').text()).not.toContain('로그인')

    await reply({ data: { accessToken: 'token' } })
    expect(app.get('header').text()).toContain('테스터')
  })

  it.each([401, 503])('복원하지 못하면(%i) 헤더에 로그인 버튼을 보여준다', async (status) => {
    const { app, reply } = await open()

    await reply({ status })

    expect(app.get('header').text()).toContain('로그인')
  })
})
