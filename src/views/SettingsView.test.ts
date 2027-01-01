import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import SettingsView from '@/views/SettingsView.vue'
import { useAuthStore } from '@/stores/auth'
import { createFakeApi, makeUser } from '@/test/fakeApi'

const ME = 'GET /api/v1/users/me'
const ACCOUNTS = 'GET /api/v1/auth/oauth/accounts'
const ALERT = 'GET /api/v1/notifications/settings'
const RESET = 'POST /api/v1/auth/password-reset'

let pinia: Pinia
let api: ReturnType<typeof createFakeApi>

beforeEach(() => {
  // jsdom에 없는 API(섹션 메뉴 활성 표시용)
  vi.stubGlobal('IntersectionObserver', class { observe() {} unobserve() {} disconnect() {} })
  pinia = createPinia()
  setActivePinia(pinia)
  api = createFakeApi()
  api.on(ACCOUNTS, () => ({ data: ['GOOGLE'] }))
  api.on(ALERT, () => ({ data: { site: true, email: true } }))
})

async function render(user: ReturnType<typeof makeUser>) {
  api.on(ME, () => ({ data: user }))
  const auth = useAuthStore()
  auth.accessToken = 'token'
  auth.user = user
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:path(.*)*', component: {} }] })
  const view = mount(SettingsView, { global: { plugins: [pinia, router], stubs: { teleport: true } } })
  await flushPromises()
  return view
}

const button = (view: Awaited<ReturnType<typeof render>>, text: string) =>
  view.findAll('button').find((b) => b.text().includes(text))

describe('SettingsView', () => {
  it('비밀번호가 없는 회원에게는 현재 비밀번호를 묻지 않고 설정 메일과 구글 확인 탈퇴를 보여준다', async () => {
    api.on(RESET, () => ({}))
    const view = await render(makeUser({ hasPassword: false, email: 'me@example.com' }))

    expect(view.find('#pw-current').exists()).toBe(false)
    expect(view.find('#set-account-pw').exists()).toBe(false)
    await button(view, '비밀번호 설정 메일 받기')!.trigger('click')
    await flushPromises()
    expect(api.requests.find((r) => r.url.endsWith('/password-reset'))?.body).toEqual({ email: 'me@example.com' })

    await button(view, '회원 탈퇴')!.trigger('click')
    expect(view.find('#withdraw-pw').exists()).toBe(false)
    expect(button(view, '구글로 확인하고 탈퇴')).toBeDefined()
  })

  it('비밀번호가 있으면(이 값이 없는 예전 서버 포함) 지금처럼 비밀번호로 확인한다', async () => {
    api.on(ACCOUNTS, () => ({ status: 404, code: '1002' }))
    const { hasPassword: _, ...oldServerUser } = makeUser()

    const view = await render(oldServerUser as ReturnType<typeof makeUser>)

    expect(view.find('#pw-current').exists()).toBe(true)
    expect(view.find('#set-account-pw').exists()).toBe(true)
    await button(view, '회원 탈퇴')!.trigger('click')
    expect(view.find('#withdraw-pw').exists()).toBe(true)
  })

  it('일정 알림을 끄면 나머지 값과 함께 바로 저장하고, 실패하면 켜진 채로 둔다', async () => {
    const view = await render(makeUser())
    const email = () => view.findAll('[role="switch"]')[1]
    api.on('PUT /api/v1/notifications/settings', () => ({ status: 500 }))
    await email().trigger('click')
    await flushPromises()
    expect(email().attributes('aria-checked')).toBe('true')

    api.on('PUT /api/v1/notifications/settings', () => ({}))
    await email().trigger('click')
    await flushPromises()

    expect(email().attributes('aria-checked')).toBe('false')
    expect(api.requests.at(-1)!.body).toEqual({ site: true, email: false })
  })
})
