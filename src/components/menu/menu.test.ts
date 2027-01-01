import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { h } from 'vue'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import AppSidebar from '@/components/menu/AppSidebar.vue'
import MobileMenu from '@/components/menu/MobileMenu.vue'
import { useAuthStore } from '@/stores/auth'
import { useBoardStore } from '@/stores/board'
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
afterEach(() => app.unmount())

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

  it.each([
    ['ADMIN', true],
    ['USER', false],
  ] as const)('%s에게 관리자 링크를 보여주는지: %s', async (role, shown) => {
    const auth = useAuthStore()
    auth.accessToken = 'token'
    auth.user = makeUser({ roles: [role] })
    await open('/')

    expect(sidebar().find('[aria-label="관리자"]').exists()).toBe(shown)
  })
})

describe('휴대폰 메뉴', () => {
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

  it('로그인하면 왼쪽 사용자를 눌러 일정·알림·설정 목록을 연다. 관리자는 관리자에게만 보인다', async () => {
    const auth = useAuthStore()
    auth.accessToken = 'token'
    auth.user = makeUser({ roles: ['USER'] })
    await open('/')
    const account = () => app.get('header [aria-label="내 메뉴"]').trigger('click')
    const rows = () => [...sheet()!.querySelectorAll('li')].map((li) => li.textContent?.trim())
    await account()
    expect(rows()).toEqual(['일정 관리', '알림', '설정', expect.stringContaining('화면 모양'), '로그아웃'])

    await clickInSheet('일정 관리')
    expect(router.currentRoute.value.path).toBe('/schedule')
    expect(sheet()).toBeNull()

    auth.user = makeUser({ roles: ['ADMIN'] })
    await account()
    expect(rows()).toContain('관리자')
  })

  it('로그인하지 않으면 사용자 버튼이 없고 메뉴에 로그인이 있다', async () => {
    await open('/')
    expect(app.find('header [aria-label="내 메뉴"]').exists()).toBe(false)
    await openSheet()

    await clickInSheet('로그인')

    expect(router.currentRoute.value.path).toBe('/login')
  })
})
