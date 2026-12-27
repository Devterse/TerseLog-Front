import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { createMemoryHistory, createRouter, RouterView, type Router } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import PostEditorView from '@/views/PostEditorView.vue'
import { useAuthStore } from '@/stores/auth'
import { createFakeApi, deferred, makeUser } from '@/test/fakeApi'

const LOGOUT = 'POST /api/v1/auth/logout'
const board = { id: 1, name: '개발', description: '', writePermission: 'USER' as const }

let api: ReturnType<typeof createFakeApi>
let router: Router
let app: VueWrapper
const confirm = vi.fn()

beforeEach(() => {
  setActivePinia(createPinia())
  api = createFakeApi()
  api.on('GET /api/v1/boards', () => ({ data: [board] }))
  api.on('GET /api/v1/posts/7', () => ({
    data: { id: 7, title: '원래 제목', content: '원래 본문', viewCnt: 0, commentCnt: 0, board, user: { id: 1, nickname: '테스터' }, createAt: '', updateAt: '' },
  }))
  const auth = useAuthStore()
  auth.accessToken = 'token'
  auth.user = makeUser()
  confirm.mockReset().mockReturnValue(false)
  vi.stubGlobal('confirm', confirm)
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  })
})

afterEach(() => app.unmount())

async function open(path: string) {
  const page = { render: () => null }
  router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: page },
      { path: '/login', name: 'login', component: page },
      { path: '/settings', name: 'settings', component: page, beforeEnter: () => ({ name: 'login' }) },
      { path: '/boards/:boardId', name: 'board', component: page },
      { path: '/boards/:boardId/write', name: 'post-create', component: PostEditorView },
      { path: '/posts/:postId', name: 'post-detail', component: page },
      { path: '/posts/:postId/edit', name: 'post-edit', component: PostEditorView },
    ],
  })
  await router.push(path)
  app = mount({ render: () => [h(AppHeader), h(RouterView)] }, { global: { plugins: [router] } })
  await flushPromises()
}

const path = () => router.currentRoute.value.path
const title = () => app.get<HTMLInputElement>('#post-title')

// 새로고침·탭 닫기. 브라우저가 확인 창을 띄우면 true
function reloadAsks() {
  const event = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(event)
  return event.defaultPrevented
}

describe('쓰던 글을 두고 떠날 때', () => {
  it('취소하면 화면과 입력한 내용을 유지한다', async () => {
    await open('/boards/1/write')
    await title().setValue('쓰던 제목')

    await router.push('/')

    expect(confirm).toHaveBeenCalledOnce()
    expect(path()).toBe('/boards/1/write')
    expect(title().element.value).toBe('쓰던 제목')
  })

  it('확인하면 떠난다', async () => {
    confirm.mockReturnValue(true)
    await open('/boards/1/write')
    await title().setValue('쓰던 제목')

    await router.push('/')

    expect(path()).toBe('/')
  })

  it('다른 화면으로 다시 보내는 이동에서도 한 번만 묻는다', async () => {
    confirm.mockReturnValue(true)
    await open('/boards/1/write')
    await title().setValue('쓰던 제목')

    await router.push('/settings')

    expect(path()).toBe('/login')
    expect(confirm).toHaveBeenCalledOnce()
  })

  it('다른 글의 편집 화면으로 옮길 때도 묻는다', async () => {
    await open('/posts/7/edit')
    await title().setValue('고친 제목')

    await router.push('/posts/8/edit')

    expect(confirm).toHaveBeenCalledOnce()
    expect(title().element.value).toBe('고친 제목')
  })

  it('새로고침하거나 탭을 닫을 때도 묻는다', async () => {
    await open('/boards/1/write')
    expect(reloadAsks()).toBe(false)

    await title().setValue('쓰던 제목')
    expect(reloadAsks()).toBe(true)

    await title().setValue('')
    expect(reloadAsks()).toBe(false)
  })

  it('로그아웃을 눌렀다가 취소하면 로그아웃하지 않는다', async () => {
    api.on(LOGOUT, () => ({}))
    await open('/boards/1/write')
    await title().setValue('쓰던 제목')

    await app.get('[aria-label="로그아웃"]').trigger('click')
    await flushPromises()

    expect(api.count(LOGOUT)).toBe(0)
    expect(useAuthStore().isAuthenticated).toBe(true)
    expect(title().element.value).toBe('쓰던 제목')
  })
})

describe('묻지 않는 경우', () => {
  it('바뀐 내용이 없으면 바로 떠난다', async () => {
    await open('/posts/7/edit')

    await router.push('/')

    expect(path()).toBe('/')
    expect(confirm).not.toHaveBeenCalled()
  })

  it('저장한 뒤에는 바로 글로 이동한다', async () => {
    api.on('PUT /api/v1/posts/7', () => ({}))
    await open('/posts/7/edit')
    await title().setValue('고친 제목')

    await app.get('form').trigger('submit')
    await flushPromises()

    expect(path()).toBe('/posts/7')
    expect(confirm).not.toHaveBeenCalled()
  })

  it('저장에 실패하면 여전히 떠나기 전에 묻는다', async () => {
    api.on('PUT /api/v1/posts/7', () => ({ status: 500 }))
    await open('/posts/7/edit')
    await title().setValue('고친 제목')
    await app.get('form').trigger('submit')
    await flushPromises()

    await router.push('/')

    expect(confirm).toHaveBeenCalledOnce()
    expect(path()).toBe('/posts/7/edit')
  })
})

describe('이미지를 올리는 중에 저장할 때', () => {
  const UPLOAD = 'POST /api/v1/images'
  const CREATE = 'POST /api/v1/boards/1/posts'
  const submitButton = () => app.get<HTMLButtonElement>('button[type="submit"]').element
  const body = () => app.get<HTMLTextAreaElement>('textarea')

  async function drop(...names: string[]) {
    const files = names.map((name) => new File(['x'], name, { type: 'image/png' }))
    await body().trigger('drop', { dataTransfer: { files } })
    await flushPromises()
  }

  it('끝날 때까지 저장하지 않고, 끝나면 이미지가 든 글을 저장한다', async () => {
    const upload = deferred<{ data: { url: string } }>()
    api.on(UPLOAD, () => upload.promise)
    api.on(CREATE, () => ({ status: 201, data: 9 }))
    await open('/boards/1/write')
    await title().setValue('제목')
    await body().setValue('본문')

    await drop('a.png')
    expect(submitButton().disabled).toBe(true)
    await app.get('form').trigger('submit')
    await flushPromises()
    expect(api.count(CREATE)).toBe(0)

    upload.resolve({ data: { url: '/images/a.png' } })
    await flushPromises()
    expect(submitButton().disabled).toBe(false)
    await app.get('form').trigger('submit')
    await flushPromises()

    const sent = api.requests.find((r) => r.method === 'POST' && r.url.endsWith('/posts'))
    expect(sent?.body).toMatchObject({ content: expect.stringContaining('/images/a.png') })
  })

  it('나눠서 올린 이미지가 모두 끝나야 저장할 수 있다', async () => {
    const uploads = [deferred<{ data: { url: string } }>(), deferred<{ data: { url: string } }>()]
    let next = 0
    api.on(UPLOAD, () => uploads[next++].promise)
    await open('/boards/1/write')

    await drop('a.png')
    await drop('b.png')
    uploads[0].resolve({ data: { url: '/images/a.png' } })
    await flushPromises()
    expect(submitButton().disabled).toBe(true)

    uploads[1].resolve({ data: { url: '/images/b.png' } })
    await flushPromises()
    expect(submitButton().disabled).toBe(false)
  })

  it('올리기에 실패하면 다시 저장할 수 있다', async () => {
    api.on(UPLOAD, () => ({ status: 500 }))
    await open('/boards/1/write')

    await drop('a.png')

    expect(submitButton().disabled).toBe(false)
  })
})
