import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { createMemoryHistory, createRouter, RouterView, type Router } from 'vue-router'
import AppSidebar from '@/components/menu/AppSidebar.vue'
import PostEditorView from '@/views/PostEditorView.vue'
import { AUTOSAVE_DELAY_MS } from '@/composables/usePostDraft'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { createFakeApi, deferred, makeUser } from '@/test/fakeApi'

const LOGOUT = 'POST /api/v1/auth/logout'
const board = { id: 1, name: '개발', description: '', writePermission: 'USER' as const, icon: 'FOLDER' as const }

let api: ReturnType<typeof createFakeApi>
let router: Router
let app: VueWrapper
const confirm = vi.fn()

beforeEach(() => {
  setActivePinia(createPinia())
  api = createFakeApi()
  api.on('GET /api/v1/boards', () => ({ data: [board] }))
  api.on('GET /api/v1/drafts', () => ({ data: [] }))
  api.on('GET /api/v1/posts/7', () => ({
    data: { id: 7, title: '원래 제목', content: '원래 본문', visibility: 'PRIVATE', viewCnt: 0, commentCnt: 0, board, user: { id: 1, nickname: '테스터' }, createAt: '', updateAt: '' },
  }))
  const auth = useAuthStore()
  auth.accessToken = 'token'
  auth.user = makeUser()
  confirm.mockReset().mockReturnValue(false)
  vi.stubGlobal('confirm', confirm)
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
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
      { path: '/boards/:boardId(\\d+)?/write', name: 'post-create', component: PostEditorView },
      { path: '/drafts', name: 'drafts', component: page },
      { path: '/posts/:postId', name: 'post-detail', component: page },
      { path: '/posts/:postId/edit', name: 'post-edit', component: PostEditorView },
    ],
  })
  await router.push(path)
  app = mount({ render: () => [h(AppSidebar), h(RouterView)] }, { global: { plugins: [router] } })
  await flushPromises()
}

const path = () => router.currentRoute.value.path
const title = () => app.get<HTMLInputElement>('#post-title')

async function clickLogout() {
  await app.get('[aria-label="내 메뉴"]').trigger('click')
  await app.findAll('button').find((b) => b.text() === '로그아웃')!.trigger('click')
  await flushPromises()
}

// 새로고침·탭 닫기. 브라우저가 확인 창을 띄우면 true
function reloadAsks() {
  const event = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(event)
  return event.defaultPrevented
}

describe('고치던 글을 두고 떠날 때', () => {
  it('취소하면 화면과 입력한 내용을 유지한다', async () => {
    await open('/posts/7/edit')
    await title().setValue('고친 제목')

    await router.push('/')

    expect(confirm).toHaveBeenCalledOnce()
    expect(path()).toBe('/posts/7/edit')
    expect(title().element.value).toBe('고친 제목')
  })

  it('확인하면 떠난다', async () => {
    confirm.mockReturnValue(true)
    await open('/posts/7/edit')
    await title().setValue('고친 제목')

    await router.push('/')

    expect(path()).toBe('/')
  })

  it('다른 화면으로 다시 보내는 이동에서도 한 번만 묻는다', async () => {
    confirm.mockReturnValue(true)
    await open('/posts/7/edit')
    await title().setValue('고친 제목')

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
    await open('/posts/7/edit')
    expect(reloadAsks()).toBe(false)

    await title().setValue('고친 제목')
    expect(reloadAsks()).toBe(true)

    await title().setValue('원래 제목')
    expect(reloadAsks()).toBe(false)
  })

  it('로그아웃을 눌렀다가 취소하면 로그아웃하지 않는다', async () => {
    api.on(LOGOUT, () => ({}))
    await open('/posts/7/edit')
    await title().setValue('고친 제목')

    await clickLogout()

    expect(api.count(LOGOUT)).toBe(0)
    expect(useAuthStore().isAuthenticated).toBe(true)
    expect(title().element.value).toBe('고친 제목')
  })
})

describe('로그아웃 요청이 실패할 때', () => {
  it('실패를 알리고 로그인 상태를 유지해 다시 시도할 수 있다', async () => {
    api.on(LOGOUT, () => ({ status: 503, message: '잠시 후 다시 시도해 주세요.' }))
    await open('/boards/1')

    await clickLogout()

    expect(useAuthStore().isAuthenticated).toBe(true)
    expect(useToastStore().items.map((t) => t.type)).toEqual(['error'])

    api.on(LOGOUT, () => ({}))
    await clickLogout()

    expect(useAuthStore().isAuthenticated).toBe(false)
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

describe('메인페이지에서 글쓰기를 눌러 게시판 없이 열 때', () => {
  const PUBLISH = 'POST /api/v1/boards/2/posts'
  const select = () => app.get<HTMLSelectElement>('#post-board')

  it('게시판을 골라야 올릴 수 있고, 고르라고 해도 쓴 내용은 그대로다', async () => {
    api.on('GET /api/v1/boards', () => ({ data: [board, { ...board, id: 2, name: '여행' }] }))
    api.on(PUBLISH, () => ({ status: 201, data: 9 }))
    await open('/boards/write')
    await title().setValue('제목')
    await app.get('textarea').setValue('본문')

    await app.get('form').trigger('submit')
    await flushPromises()
    expect(app.text()).toContain('게시판을 선택해주세요.')
    expect(title().element.value).toBe('제목')

    await select().setValue(2)
    await app.get('form').trigger('submit')
    await flushPromises()
    expect(api.count(PUBLISH)).toBe(1)
  })

  it('쓸 수 있는 게시판이 하나뿐이면 골라 둔다', async () => {
    api.on('GET /api/v1/boards', () => ({ data: [board, { ...board, id: 2, name: '공지', writePermission: 'ADMIN' }] }))
    await open('/boards/write')

    expect(select().element.selectedOptions[0].text).toBe('개발')
  })
})

describe('임시저장', () => {
  const CREATE_DRAFT = 'POST /api/v1/drafts'
  const UPDATE_DRAFT = 'PUT /api/v1/drafts/5'
  const PUBLISH = 'POST /api/v1/boards/1/posts'
  const draft = { id: 5, title: '쓰던 제목', content: '쓰던 본문', boardId: 1, visibility: 'PRIVATE', updateAt: '2026-12-28T01:00:00Z' }
  const body = () => app.get<HTMLTextAreaElement>('textarea')
  const sent = (route: string) => api.requests.filter((r) => `${r.method} ${r.url}` === route).map((r) => r.body)

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    api.on(CREATE_DRAFT, () => ({ status: 201, data: 5 }))
    api.on(UPDATE_DRAFT, () => ({}))
    api.on('GET /api/v1/drafts/5', () => ({ data: draft }))
  })
  afterEach(() => vi.useRealTimers())

  async function autosave() {
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS)
    await flushPromises()
  }

  it('쓰는 동안 자동으로 저장하고, 그 뒤로는 같은 임시저장을 고친다', async () => {
    await open('/boards/1/write')
    await title().setValue('제목')
    await autosave()
    expect(sent(CREATE_DRAFT)).toEqual([{ boardId: 1, title: '제목', content: '', visibility: 'PUBLIC' }])

    await body().setValue('본문')
    await autosave()

    expect(api.count(CREATE_DRAFT)).toBe(1)
    expect(sent(UPDATE_DRAFT)).toEqual([{ boardId: 1, title: '제목', content: '본문', visibility: 'PUBLIC' }])
  })

  it('저장하면 새로고침해도 이어 쓰게 주소에 남기고, 쓰던 내용은 그대로 둔다', async () => {
    await open('/boards/1/write')
    await title().setValue('제목')
    await autosave()

    expect(router.currentRoute.value.fullPath).toBe('/boards/1/write?draft=5')
    expect(title().element.value).toBe('제목')
    expect(confirm).not.toHaveBeenCalled()

    await router.push('/')
    expect(confirm).not.toHaveBeenCalled()
  })

  it('저장하는 동안 더 쓴 내용은 저장되지 않은 것으로 남아 다음에 저장한다', async () => {
    const first = deferred<{ status: number; data: number }>()
    api.on(CREATE_DRAFT, () => first.promise)
    await open('/boards/1/write')
    await title().setValue('제목')
    await autosave()
    await title().setValue('제목 더')
    first.resolve({ status: 201, data: 5 })
    await flushPromises()

    expect(title().element.value).toBe('제목 더')
    expect(reloadAsks()).toBe(true)

    await autosave()
    expect(sent(UPDATE_DRAFT)).toEqual([{ boardId: 1, title: '제목 더', content: '', visibility: 'PUBLIC' }])
    expect(reloadAsks()).toBe(false)
  })

  it('아무것도 쓰지 않았거나 공개된 글을 고치는 중이면 저장하지 않는다', async () => {
    await open('/boards/1/write')
    await title().setValue('   ')
    await autosave()
    app.unmount()

    await open('/posts/7/edit')
    await title().setValue('고친 제목')
    await autosave()

    expect(api.count(CREATE_DRAFT)).toBe(0)
  })

  it('자동 저장에 실패하면 알리고, 내용을 둔 채 다시 저장한다', async () => {
    api.on(CREATE_DRAFT, () => ({ status: 409, code: 'p019', message: '임시저장한 글이 너무 많습니다.' }))
    await open('/boards/1/write')
    await title().setValue('제목')
    await autosave()
    expect(app.text()).toContain('임시저장한 글이 너무 많습니다.')
    expect(reloadAsks()).toBe(true)

    api.on(CREATE_DRAFT, () => ({ status: 201, data: 5 }))
    await autosave()
    expect(app.text()).toContain('임시저장됨')
    expect(reloadAsks()).toBe(false)
  })

  it('다른 화면으로 가면 기다리지 않고 저장한 뒤 묻지 않고 떠난다', async () => {
    await open('/boards/1/write')
    await title().setValue('제목')

    await router.push('/')

    expect(sent(CREATE_DRAFT)).toEqual([{ boardId: 1, title: '제목', content: '', visibility: 'PUBLIC' }])
    expect(path()).toBe('/')
    expect(confirm).not.toHaveBeenCalled()
  })

  it('떠날 때 저장하지 못하면 묻고, 취소하면 쓰던 내용을 유지한다', async () => {
    api.on(CREATE_DRAFT, () => ({ status: 500 }))
    await open('/boards/1/write')
    await title().setValue('제목')

    await router.push('/')

    expect(confirm).toHaveBeenCalledOnce()
    expect(path()).toBe('/boards/1/write')
    expect(title().element.value).toBe('제목')
  })

  it('저장하는 동안 다른 곳을 또 누르면 한 번만 저장하고 마지막에 누른 곳으로 간다', async () => {
    const saving = deferred<{ status: number; data: number }>()
    api.on(CREATE_DRAFT, () => saving.promise)
    await open('/boards/1/write')
    await title().setValue('제목')

    const moves = [router.push('/'), router.push('/drafts')]
    await flushPromises()
    saving.resolve({ status: 201, data: 5 })
    await Promise.all(moves)

    expect(api.count(CREATE_DRAFT)).toBe(1)
    expect(path()).toBe('/drafts')
    expect(confirm).not.toHaveBeenCalled()
  })

  it('떠나려고 저장하는 동안 더 쓴 내용도 저장한다', async () => {
    const saving = deferred<{ status: number; data: number }>()
    api.on(CREATE_DRAFT, () => saving.promise)
    await open('/boards/1/write')
    await title().setValue('제목')
    const move = router.push('/')
    await flushPromises()
    await title().setValue('제목 더')
    saving.resolve({ status: 201, data: 5 })
    await move

    expect(sent(UPDATE_DRAFT)).toEqual([{ boardId: 1, title: '제목 더', content: '', visibility: 'PUBLIC' }])
    expect(path()).toBe('/')
    expect(confirm).not.toHaveBeenCalled()
  })

  it('로그아웃하면 쓰던 글을 저장한 뒤 로그아웃한다', async () => {
    api.on(LOGOUT, () => ({}))
    await open('/boards/1/write')
    await title().setValue('제목')

    await clickLogout()

    expect(api.requests.filter((r) => r.method === 'POST').map((r) => r.url)).toEqual(['/api/v1/drafts', '/api/v1/auth/logout'])
    expect(path()).toBe('/login')
  })

  it('이미 로그아웃됐거나 이미지를 올리는 중이면 저장하지 않고 묻는다', async () => {
    api.on('POST /api/v1/images', () => deferred<{ data: { url: string } }>().promise)
    await open('/boards/1/write')
    await title().setValue('제목')
    await body().trigger('drop', { dataTransfer: { files: [new File(['x'], 'a.png', { type: 'image/png' })] } })
    await router.push('/')
    expect(confirm).toHaveBeenCalledTimes(1)
    app.unmount()

    await open('/boards/1/write')
    await title().setValue('제목')
    useAuthStore().clearSession()
    await router.push('/')

    expect(confirm).toHaveBeenCalledTimes(2)
    expect(api.count(CREATE_DRAFT)).toBe(0)
  })

  it('다른 탭에서 지운 임시저장이면 새로 저장한다', async () => {
    await open('/boards/1/write?draft=5')
    api.on(UPDATE_DRAFT, () => ({ status: 404, code: 'p018' }))
    api.on(CREATE_DRAFT, () => ({ status: 201, data: 6 }))
    await title().setValue('계속 쓰는 제목')
    await autosave()

    expect(sent(CREATE_DRAFT)).toEqual([{ boardId: 1, title: '계속 쓰는 제목', content: '쓰던 본문', visibility: 'PRIVATE' }])
    expect(router.currentRoute.value.query.draft).toBe('6')
    expect(title().element.value).toBe('계속 쓰는 제목')
  })

  it('저장해 둔 글을 불러와 이어 쓰고, 게시하면 그 임시저장을 함께 지운다', async () => {
    api.on(PUBLISH, () => ({ status: 201, data: 9 }))
    await open('/boards/1/write?draft=5')
    expect(title().element.value).toBe('쓰던 제목')
    expect(body().element.value).toBe('쓰던 본문')

    await app.get('form').trigger('submit')
    await flushPromises()

    expect(sent(PUBLISH)).toEqual([{ title: '쓰던 제목', content: '쓰던 본문', draftId: 5, visibility: 'PRIVATE' }])
    expect(path()).toBe('/posts/9')
  })

  it('저장하는 중에 게시하면 저장이 끝난 뒤 게시해 임시저장이 남지 않는다', async () => {
    const saving = deferred<{ status: number; data: number }>()
    api.on(CREATE_DRAFT, () => saving.promise)
    api.on(PUBLISH, () => ({ status: 201, data: 9 }))
    await open('/boards/1/write')
    await title().setValue('제목')
    await body().setValue('본문')
    await autosave()

    await app.get('form').trigger('submit')
    await flushPromises()
    expect(api.count(PUBLISH)).toBe(0)

    saving.resolve({ status: 201, data: 5 })
    await flushPromises()
    expect(sent(PUBLISH)).toEqual([{ title: '제목', content: '본문', draftId: 5, visibility: 'PUBLIC' }])
    expect(path()).toBe('/posts/9')
  })

  it('게시판이 없는 임시저장은 게시판을 골라야 게시된다', async () => {
    api.on('GET /api/v1/drafts/5', () => ({ data: { ...draft, boardId: null } }))
    api.on(PUBLISH, () => ({ status: 201, data: 9 }))
    await open('/boards/write?draft=5')

    await app.get('form').trigger('submit')
    await flushPromises()
    expect(app.text()).toContain('게시판을 선택해주세요.')
    expect(api.count(PUBLISH)).toBe(0)

    await app.get('#post-board').setValue(1)
    await app.get('form').trigger('submit')
    await flushPromises()
    expect(api.count(PUBLISH)).toBe(1)
  })

  it('없는 임시저장이면 빈 글쓰기 화면 대신 알려 준다', async () => {
    api.on('GET /api/v1/drafts/5', () => ({ status: 404, code: 'p018', message: '임시저장한 글이 없습니다.' }))
    await open('/boards/1/write?draft=5')

    expect(app.text()).toContain('임시저장한 글이 없습니다.')
    expect(app.find('#post-title').exists()).toBe(false)
  })
})

describe('공개 범위', () => {
  const PUBLISH = 'POST /api/v1/boards/1/posts'
  const UPDATE = 'PUT /api/v1/posts/7'
  const option = (value: string) => app.get<HTMLInputElement>(`input[name="visibility"][value="${value}"]`)
  const sentVisibility = (method: string) =>
    (api.requests.find((r) => r.method === method && r.url.includes('/posts'))?.body as { visibility: string }).visibility

  async function submit() {
    await app.get('form').trigger('submit')
    await flushPromises()
  }

  it('새 글은 공개가 기본이고, 나만 보기를 고르면 그대로 보낸다', async () => {
    api.on(PUBLISH, () => ({ status: 201, data: 9 }))
    await open('/boards/1/write')
    expect(option('PUBLIC').element.checked).toBe(true)

    await option('PRIVATE').setValue()
    await title().setValue('제목')
    await app.get('textarea').setValue('본문')
    await submit()

    expect(sentVisibility('POST')).toBe('PRIVATE')
  })

  it('나만 보기 글을 고칠 때 그대로 유지하고, 바꾸면 저장하지 않은 내용으로 본다', async () => {
    api.on(UPDATE, () => ({}))
    await open('/posts/7/edit')
    expect(option('PRIVATE').element.checked).toBe(true)
    expect(reloadAsks()).toBe(false)

    await option('PUBLIC').setValue()
    expect(reloadAsks()).toBe(true)
    await option('PRIVATE').setValue()
    await submit()

    expect(sentVisibility('PUT')).toBe('PRIVATE')
  })

  it('임시저장한 나만 보기 글을 이어 쓰면 나만 보기로 남아 있다', async () => {
    api.on('GET /api/v1/drafts/5', () => ({
      data: { id: 5, title: '제목', content: '본문', boardId: 1, visibility: 'PRIVATE', updateAt: '2026-12-28T01:00:00Z' },
    }))
    await open('/boards/1/write?draft=5')

    expect(option('PRIVATE').element.checked).toBe(true)
  })

  it('관리자가 남의 글을 고칠 때는 공개 범위를 고를 수 없다', async () => {
    useAuthStore().user = makeUser({ id: 2, roles: ['ADMIN'] })
    await open('/posts/7/edit')

    expect(title().element.value).toBe('원래 제목')
    expect(app.find('input[name="visibility"]').exists()).toBe(false)
  })
})
