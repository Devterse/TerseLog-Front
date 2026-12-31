import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter, RouterView, type Router } from 'vue-router'
import PostDetailView from '@/views/PostDetailView.vue'
import { useToastStore } from '@/stores/toast'
import { createFakeApi, deferred } from '@/test/fakeApi'
import type { PostResponse } from '@/types/api'

let api: ReturnType<typeof createFakeApi>
let router: Router
let app: VueWrapper
const writeText = vi.fn()

function onPost(id: number, overrides: Partial<PostResponse> = {}, adjacent: unknown = { previous: null, next: null }) {
  const post = {
    id, title: `글 ${id}`, content: '본문', visibility: 'PUBLIC', viewCnt: 0, commentCnt: 0,
    board: { id: 1, name: '개발', description: '', writePermission: 'USER' },
    user: { id: 1, nickname: '테스터' }, createAt: '2026-12-31T00:00:00Z', updateAt: '2026-12-31T00:00:00Z', ...overrides,
  }
  api.on(`GET /api/v1/posts/${id}`, () => ({ data: post }))
  api.on(`GET /api/v1/posts/${id}/adjacent`, () => ({ data: adjacent }))
  api.on(`GET /api/v1/posts/${id}/comments`, () => ({
    data: { content: [], page: 1, size: 10, totalElements: 0, totalPages: 0, first: true, last: true },
  }))
}

beforeEach(() => {
  setActivePinia(createPinia())
  api = createFakeApi()
  // jsdom에 없는 API(목차 활성 표시·이동, 복사)
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} })
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  Element.prototype.scrollIntoView = vi.fn()
  writeText.mockReset().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
})
afterEach(() => app.unmount())

async function open(path: string) {
  const page = { render: () => null }
  router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: page },
      { path: '/login', name: 'login', component: page },
      { path: '/boards/:boardId', name: 'board', component: page },
      { path: '/posts/:postId', name: 'post-detail', component: PostDetailView },
      { path: '/posts/:postId/edit', name: 'post-edit', component: page },
    ],
  })
  await router.push(path)
  app = mount(RouterView, { global: { plugins: [router] }, attachTo: document.body })
  await flushPromises()
}

const NAV = '[aria-label="이전 글과 다음 글"]'
const TOC = 'nav[aria-label="목차"]'

describe('이전 글·다음 글', () => {
  it('누르면 그 글로 옮겨 가고, 옮겨 간 글의 이전·다음 글로 바뀐다', async () => {
    onPost(2, {}, { previous: { id: 1, title: '글 1' }, next: null })
    onPost(1, {}, { previous: null, next: { id: 2, title: '글 2' } })
    await open('/posts/2')
    expect(app.get(NAV).text()).toContain('이전 글')
    expect(app.get(NAV).text()).not.toContain('다음 글')

    await app.get(`${NAV} a`).trigger('click')
    await flushPromises()

    expect(app.get('h1').text()).toBe('글 1')
    expect(app.get(`${NAV} a`).attributes('href')).toBe('/posts/2')
  })

  it('앞뒤 글이 없거나 불러오지 못해도 글은 그대로 보인다', async () => {
    onPost(1)
    await open('/posts/1')
    expect(app.find(NAV).exists()).toBe(false)
    app.unmount()

    onPost(1)
    api.on('GET /api/v1/posts/1/adjacent', () => ({ status: 500 }))
    await open('/posts/1')
    expect(app.get('h1').text()).toBe('글 1')
    expect(app.find(NAV).exists()).toBe(false)
  })

  it('다른 글로 옮긴 뒤 늦게 온 이전 글 정보는 반영하지 않는다', async () => {
    const late = deferred<{ data: unknown }>()
    onPost(1)
    api.on('GET /api/v1/posts/1/adjacent', () => late.promise)
    onPost(2, {}, { previous: { id: 3, title: '맞는 글' }, next: null })
    await open('/posts/1')

    await router.push('/posts/2')
    await flushPromises()
    late.resolve({ data: { previous: { id: 9, title: '늦은 글' }, next: null } })
    await flushPromises()

    expect(app.get(NAV).text()).toContain('맞는 글')
    expect(app.get(NAV).text()).not.toContain('늦은 글')
  })
})

describe('목차', () => {
  it('제목이 둘 이상이면 보이고, 누르면 그 제목으로 옮긴다', async () => {
    onPost(1, { content: '## 하나\n\n글\n\n## 둘\n\n글' })
    await open('/posts/1')
    const buttons = app.get(TOC).findAll('button')
    expect(buttons.map((b) => b.text())).toEqual(['하나', '둘'])

    await buttons[1].trigger('click')

    expect(document.activeElement?.textContent).toBe('둘')
    expect(buttons[1].attributes('aria-current')).toBe('location')
  })

  it('제목이 하나뿐이면 보이지 않는다', async () => {
    onPost(1, { content: '## 하나\n\n글' })
    await open('/posts/1')

    expect(app.find(TOC).exists()).toBe(false)
  })
})

describe('코드 복사', () => {
  const copyButton = () => app.get('.code-copy')

  it('색을 입힌 표시 없이 코드만 복사하고 복사했다고 알린다', async () => {
    onPost(1, { content: '```ts\nconst a = "<b>"\nlet b\n```' })
    await open('/posts/1')

    await copyButton().trigger('click')
    await flushPromises()

    expect(writeText).toHaveBeenCalledWith('const a = "<b>"\nlet b')
    expect(copyButton().text()).toBe('복사됨')
  })

  it('복사하지 못하면 오류로 알린다', async () => {
    writeText.mockRejectedValue(new Error('거부됨'))
    onPost(1, { content: '```\nx\n```' })
    await open('/posts/1')

    await copyButton().trigger('click')
    await flushPromises()

    expect(copyButton().text()).toBe('복사')
    expect(useToastStore().items.map((t) => t.type)).toEqual(['error'])
  })
})

it('나만 보기 글에는 표시가 붙는다', async () => {
  onPost(1, { visibility: 'PRIVATE' })
  await open('/posts/1')

  expect(app.get('header').text()).toContain('나만 보기')
})
