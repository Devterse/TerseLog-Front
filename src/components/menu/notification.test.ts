import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import AppSidebar from '@/components/menu/AppSidebar.vue'
import MobileMenu from '@/components/menu/MobileMenu.vue'
import NotificationPanel from '@/components/menu/NotificationPanel.vue'
import { useNotificationPolling } from '@/composables/useNotificationPolling'
import { useAuthStore } from '@/stores/auth'
import { createFakeApi, deferred, makeUser } from '@/test/fakeApi'
import type { NotificationResponse } from '@/types/api'

const COUNT = 'GET /api/v1/notifications/unread-count'

let api: ReturnType<typeof createFakeApi>
let items: NotificationResponse[]
let router: Router
let app: VueWrapper

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2027-01-14T09:00:00Z'), toFake: ['Date', 'setInterval', 'clearInterval'] })
  setActivePinia(createPinia())
  items = [
    { id: 2, title: '운동', date: '2027-01-14', time: '19:00', lead: 'ONE_HOUR', read: false, createAt: '2027-01-14T09:00:00Z' },
    { id: 1, title: '책 반납', date: '2027-01-08', time: null, lead: 'DAY_OF', read: true, createAt: '2027-01-08T00:00:00Z' },
  ]
  api = createFakeApi()
  api.on(COUNT, () => ({ data: items.filter((i) => !i.read).length }))
  api.on('GET /api/v1/notifications', () => ({ data: items.map((i) => ({ ...i })) }))
  api.on('PATCH /api/v1/notifications/read', () => {
    items.forEach((i) => (i.read = true))
    return {}
  })
  api.on('PATCH /api/v1/notifications/2/read', () => {
    items[0].read = true
    return {}
  })
})
afterEach(() => {
  app.unmount()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function login() {
  const auth = useAuthStore()
  auth.accessToken = 'token'
  auth.user = makeUser()
}

async function open({ wide = true, loggedIn = true } = {}) {
  vi.stubGlobal('matchMedia', () => ({ matches: wide }))
  if (loggedIn) login()
  const page = { render: () => null }
  router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: page },
      { path: '/login', component: page },
      { path: '/settings', component: page },
      { path: '/schedule', name: 'schedule', component: page },
    ],
  })
  await router.push('/')
  const Page = defineComponent({
    setup() {
      useNotificationPolling()
      return () => [h(MobileMenu), h(AppSidebar), h(NotificationPanel)]
    },
  })
  app = mount(Page, { global: { plugins: [router] }, attachTo: document.body })
  await flushPromises()
}

const bell = () => app.get('aside [aria-label^="알림"]')
const panel = () => document.querySelector<HTMLElement>('#notification-panel')
async function clickText(root: Element, text: string) {
  ;[...root.querySelectorAll<HTMLElement>('button, a')].find((b) => b.textContent?.includes(text))!.click()
  await flushPromises()
}

describe('알림', () => {
  it('읽지 않은 수를 종 버튼에 알리고, 1분마다 다시 확인한다', async () => {
    await open()
    expect(bell().attributes('aria-label')).toBe('알림, 읽지 않은 알림 1개')

    items[1].read = false
    vi.advanceTimersByTime(60_000)
    await flushPromises()

    expect(bell().attributes('aria-label')).toBe('알림, 읽지 않은 알림 2개')
  })

  it('로그인하지 않으면 확인하지 않는다', async () => {
    await open({ loggedIn: false })
    vi.advanceTimersByTime(60_000)
    await flushPromises()

    expect(api.count(COUNT)).toBe(0)
  })

  it('로그아웃하면 늦게 온 응답이 와도 앞사람의 알림을 남기지 않는다', async () => {
    await open()
    const late = deferred<{ data: number }>()
    api.on(COUNT, () => late.promise)
    vi.advanceTimersByTime(60_000)
    useAuthStore().clearSession()
    await flushPromises()
    late.resolve({ data: 5 })
    await flushPromises()
    login()
    api.on(COUNT, () => ({ status: 500 }))
    await flushPromises()

    expect(bell().attributes('aria-label')).toBe('알림')
  })

  it('종을 누르면 알림을 보여주고, 알림을 누르면 읽음으로 바꾸고 그날 일정을 연다', async () => {
    await open()
    await bell().trigger('click')
    await flushPromises()
    expect(panel()!.textContent).toContain('오늘 19:00 · 1시간 뒤에 시작해요')
    expect(panel()!.textContent).toContain('1월 8일 종일 · 지난 일정이에요')

    await clickText(panel()!, '운동')

    expect(panel()).toBeNull()
    expect(router.currentRoute.value.fullPath).toBe('/schedule?date=2027-01-14')
    expect(bell().attributes('aria-label')).toBe('알림')
  })

  it('모두 읽으면 표시가 사라진다', async () => {
    await open()
    await bell().trigger('click')
    await flushPromises()

    await clickText(panel()!, '모두 읽음')

    expect(bell().attributes('aria-label')).toBe('알림')
    expect(panel()!.textContent).not.toContain('읽지 않음')
  })

  it('Esc나 바깥을 누르면 닫히고, 종을 다시 눌러도 닫힌다', async () => {
    await open()
    await bell().trigger('click')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
    expect(panel()).toBeNull()

    await bell().trigger('click')
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await flushPromises()
    expect(panel()).toBeNull()

    await bell().trigger('click')
    await bell().trigger('pointerdown')
    await bell().trigger('click')
    expect(panel()).toBeNull()
  })

  it('휴대폰에서는 내 메뉴가 닫히고 알림 창이 올라온다', async () => {
    await open({ wide: false })
    await app.get('[aria-label="내 메뉴, 읽지 않은 알림 1개"]').trigger('click')
    await clickText(document.querySelector('[role="dialog"]')!, '알림')

    const dialogs = [...document.querySelectorAll('[role="dialog"]')]
    expect(dialogs).toHaveLength(1)
    expect(dialogs[0].textContent).toContain('운동')
  })

  it('불러오지 못하면 다시 시도할 수 있다', async () => {
    await open()
    api.on('GET /api/v1/notifications', () => ({ status: 500 }))
    await bell().trigger('click')
    await flushPromises()
    api.on('GET /api/v1/notifications', () => ({ data: items }))

    await clickText(panel()!, '다시 시도')

    expect(panel()!.textContent).toContain('운동')
  })
})
