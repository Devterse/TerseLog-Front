import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import AppSidebar from '@/components/menu/AppSidebar.vue'
import MobileMenu from '@/components/menu/MobileMenu.vue'
import { useAuthStore } from '@/stores/auth'
import { useBoardStore } from '@/stores/board'
import { useSettingsStore } from '@/stores/settings'
import { createFakeApi, makeUser } from '@/test/fakeApi'
import type { BoardResponse } from '@/types/api'

const board = (id: number, name: string, icon: string) =>
  ({ id, name, description: '', writePermission: 'USER', icon }) as BoardResponse

let router: Router
let app: VueWrapper

beforeEach(async () => {
  setActivePinia(createPinia())
  createFakeApi().on('GET /api/v1/boards', () => ({
    data: [board(1, '개발', 'CODE'), board(2, '여행', 'PLANE'), board(3, '새 기능', 'NOT_YET_KNOWN')],
  }))
  await useBoardStore().fetchBoards()
})
afterEach(() => {
  app.unmount()
  localStorage.clear()
})

async function open(path: string) {
  const page = { render: () => null }
  router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: page },
      { path: '/boards/:boardId', name: 'board', component: page },
      { path: '/login', component: page },
      { path: '/settings', component: page },
      { path: '/admin', component: page },
      { path: '/schedule', component: page },
    ],
  })
  await router.push(path)
  app = mount({ render: () => [h(MobileMenu), h(AppSidebar)] }, { global: { plugins: [router] }, attachTo: document.body })
}

const sidebar = () => app.get('aside')
const sheet = () => document.querySelector<HTMLElement>('[role="dialog"]')
async function openSheet() {
  await app.get('[aria-label="메뉴"][aria-haspopup]').trigger('click')
}
async function clickInSheet(name: string) {
  const link = [...sheet()!.querySelectorAll('a')].find((a) => a.textContent?.trim() === name)
  link!.click()
  await flushPromises()
}

function login(role: 'USER' | 'ADMIN') {
  const auth = useAuthStore()
  auth.accessToken = 'token'
  auth.user = makeUser({ roles: [role] })
}
const accountPanel = () => document.querySelector<HTMLElement>('#account-menu')
const accountButton = () => app.get('aside [aria-label="내 메뉴"]')
const labels = (root: Element | null) => [...root!.querySelectorAll('li')].map((li) => li.textContent?.trim())
async function clickRow(root: Element | null, name: string) {
  ;[...root!.querySelectorAll<HTMLElement>('li button, li a')].find((el) => el.textContent?.includes(name))!.click()
  await flushPromises()
}

describe('사이드바', () => {
  it('보고 있는 게시판을 표시한다', async () => {
    await open('/boards/2')

    expect(sidebar().findAll('[aria-current="page"]').map((a) => a.text())).toEqual(['여행'])
  })

  it('메인페이지에서는 홈을 표시한다', async () => {
    await open('/')

    expect(sidebar().findAll('nav [aria-current="page"]').map((a) => a.text())).toEqual(['홈'])
  })

  it('화면이 모르는 아이콘이 와도 폴더로 그린다', async () => {
    await open('/')

    const link = sidebar().findAll('nav a').find((a) => a.text() === '새 기능')
    expect(link!.get('svg').classes()).toContain('lucide-folder')
  })

  it('줄이면 아이콘만 남아도 이름을 읽을 수 있고, 다시 열어도 줄인 채로 있다', async () => {
    await open('/')
    await app.get('[aria-label="사이드바 줄이기"]').trigger('click')
    app.unmount()
    await open('/boards/2')

    expect(app.find('[aria-label="사이드바 펼치기"]').exists()).toBe(true)
    expect(sidebar().get('nav [aria-current="page"] .sr-only').text()).toBe('여행')
  })

  it('저장소를 막은 브라우저에서도 줄이고 펼칠 수 있다', async () => {
    const blocked = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    await open('/')
    await app.get('[aria-label="사이드바 줄이기"]').trigger('click')
    await app.get('[aria-label="사이드바 펼치기"]').trigger('click')
    blocked.mockRestore()

    expect(app.find('[aria-label="사이드바 줄이기"]').exists()).toBe(true)
  })

  it('사용자를 누르면 내 메뉴가 뜬다. 관리자는 관리자에게만 보인다', async () => {
    login('USER')
    await open('/')
    await accountButton().trigger('click')
    expect(labels(accountPanel())).toEqual(['일정 관리', '설정', expect.stringContaining('화면 모양'), '로그아웃'])

    login('ADMIN')
    await flushPromises()
    await clickRow(accountPanel(), '관리자')

    expect(router.currentRoute.value.path).toBe('/admin')
    expect(accountPanel()).toBeNull()
  })

  it('Esc나 바깥을 누르면 내 메뉴가 닫히고, Esc는 사용자 버튼으로 초점을 돌려준다', async () => {
    login('USER')
    await open('/')
    ;(accountButton().element as HTMLElement).focus()
    await accountButton().trigger('click')
    await flushPromises()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
    expect(accountPanel()).toBeNull()
    expect(document.activeElement).toBe(accountButton().element)

    await accountButton().trigger('click')
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await flushPromises()
    expect(accountPanel()).toBeNull()
  })

  it('화면 모양은 메뉴를 열어 둔 채 바꾸고, 설정은 메뉴를 닫고 보던 화면 위에 연다', async () => {
    login('USER')
    await open('/boards/2')
    await accountButton().trigger('click')
    await clickRow(accountPanel(), '화면 모양')
    expect(accountPanel()!.textContent).toContain('밝게')

    await clickRow(accountPanel(), '설정')

    expect(accountPanel()).toBeNull()
    expect(useSettingsStore()).toMatchObject({ isOpen: true, section: null })
    expect(router.currentRoute.value.path).toBe('/boards/2')
  })
})

describe('휴대폰 메뉴', () => {
  async function openAccount() {
    await openSheet()
    sheet()!.querySelector<HTMLElement>('[aria-label="내 메뉴"]')!.click()
    await flushPromises()
  }

  it('게시판을 고르면 이동하고 닫힌다', async () => {
    await open('/')
    expect(sheet()).toBeNull()
    await openSheet()

    await clickInSheet('여행')

    expect(router.currentRoute.value.path).toBe('/boards/2')
    expect(sheet()).toBeNull()
  })

  it('보고 있는 게시판을 다시 골라도 닫힌다', async () => {
    await open('/boards/2')
    await openSheet()

    await clickInSheet('여행')

    expect(sheet()).toBeNull()
  })

  it('로그인하면 메뉴 맨 아래 사용자를 눌러 내 메뉴를 연다. 관리자는 관리자에게만 보인다', async () => {
    login('USER')
    await open('/')
    await openAccount()
    expect(labels(sheet())).toEqual(['일정 관리', '설정', expect.stringContaining('화면 모양'), '로그아웃'])

    await clickInSheet('일정 관리')
    expect(router.currentRoute.value.path).toBe('/schedule')
    expect(sheet()).toBeNull()

    login('ADMIN')
    await openAccount()
    expect(labels(sheet())).toContain('관리자')

    await clickRow(sheet(), '설정')
    expect(sheet()).toBeNull()
    expect(useSettingsStore().isOpen).toBe(true)
  })

  it('내 메뉴에서 돌아가거나 닫았다 열면 게시판이 보인다', async () => {
    login('USER')
    await open('/')
    await openAccount()
    sheet()!.querySelector<HTMLElement>('[aria-label="메뉴로 돌아가기"]')!.click()
    await flushPromises()
    expect(sheet()!.textContent).toContain('여행')

    sheet()!.querySelector<HTMLElement>('[aria-label="내 메뉴"]')!.click()
    await flushPromises()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await openSheet()
    expect(sheet()!.textContent).toContain('여행')
  })

  it('로그인하지 않으면 사용자 버튼이 없고 메뉴에 로그인이 있다', async () => {
    await open('/')
    await openSheet()
    expect(sheet()!.querySelector('[aria-label="내 메뉴"]')).toBeNull()

    await clickInSheet('로그인')

    expect(router.currentRoute.value.path).toBe('/login')
  })
})
