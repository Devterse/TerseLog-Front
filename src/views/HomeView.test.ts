import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import { useAuthStore } from '@/stores/auth'
import { useBoardStore } from '@/stores/board'
import { createFakeApi, deferred, makeUser } from '@/test/fakeApi'
import type { PostSummaryResponse } from '@/types/api'

const POSTS = 'GET /api/v1/posts'
let api: ReturnType<typeof createFakeApi>

beforeEach(() => {
  setActivePinia(createPinia())
  api = createFakeApi()
})

function post(id: number, over: Partial<PostSummaryResponse> = {}): PostSummaryResponse {
  return {
    id,
    title: `글 ${id}`,
    preview: '',
    visibility: 'PUBLIC',
    viewCnt: 0,
    commentCnt: 0,
    board: { id: 1, name: '운동 일지', description: '', writePermission: 'USER', icon: 'DUMBBELL' },
    user: { id: 1, nickname: '테스터' },
    createAt: '2026-01-01T00:00:00Z',
    updateAt: '2026-01-01T00:00:00Z',
    ...over,
  }
}

const pageOf = (content: PostSummaryResponse[], totalElements = content.length, totalPages = 1, page = 1) => ({
  data: { content, page, size: 10, totalElements, totalPages, first: page === 1, last: page >= totalPages },
})

// 검색어가 없으면 새 글, 있으면 찾은 글
function serve(found: PostSummaryResponse[]) {
  api.on(POSTS, (req) => pageOf(req.params.keyValue ? found : [post(1, { title: '새 글' })]))
}

async function open(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: HomeView },
      { path: '/posts/:postId', name: 'post-detail', component: { render: () => '글 화면' } },
      { path: '/boards/:boardId(\\d+)?/write', name: 'post-create', component: { render: () => '글쓰기 화면' } },
    ],
  })
  await router.push(path)
  const view = mount({ template: '<RouterView />' }, { global: { plugins: [router] } })
  await flushPromises()
  return { view, router }
}
type View = Awaited<ReturnType<typeof open>>['view']

const input = (view: View) => view.get<HTMLInputElement>('[aria-label="검색어"]')
async function search(view: View, word: string) {
  await input(view).setValue(word)
  await view.get('[role="search"]').trigger('submit')
  await flushPromises()
}

describe('메인페이지', () => {
  it.each([
    ['USER', true],
    ['ADMIN', false],
  ] as const)('쓸 수 있는 게시판이 있을 때만 글쓰기 버튼이 있다(%s 게시판)', async (writePermission, shown) => {
    serve([])
    api.on('GET /api/v1/boards', () => ({ data: [{ ...post(1).board, writePermission }] }))
    await useBoardStore().fetchBoards()
    Object.assign(useAuthStore(), { accessToken: 'token', user: makeUser() })
    const { view } = await open('/')

    expect(view.findAll('a').some((a) => a.text() === '글쓰기' && a.attributes('href') === '/boards/write')).toBe(shown)
  })

  it('방금 올라온 글 5개를 청하고, 어느 게시판 글인지 보여준다', async () => {
    serve([])
    const { view } = await open('/')

    expect(api.requests.map((r) => r.params)).toEqual([{ size: 5 }])
    expect(view.text()).toContain('방금 올라온 글')
    expect(view.get('ol').text()).toContain('운동 일지')
  })

  it('글자를 치는 동안에는 찾지 않고, 제출하면 그 자리가 찾은 글로 바뀐다', async () => {
    serve([post(7, { title: '새벽 달리기', preview: '<b>달리기</b> 기록' })])
    const { view, router } = await open('/')

    await input(view).setValue('달리기')
    expect(api.count(POSTS)).toBe(1)
    await search(view, ' 달리기 ')

    expect(router.currentRoute.value.fullPath).toBe('/?keyValue=' + encodeURIComponent('달리기'))
    expect(view.text()).toContain('글 1개를 찾았어요')
    expect(view.text()).not.toContain('방금 올라온 글')
    expect(view.findAll('mark').map((m) => m.text())).toEqual(['달리기', '달리기'])
    expect(view.get('ol').text()).toContain('<b>달리기</b> 기록')
  })

  it('글을 읽고 뒤로 오면 찾은 목록이 그대로 있고, X를 누르면 처음으로 돌아간다', async () => {
    serve([post(7)])
    const { view, router } = await open('/')
    await search(view, '달리기')

    await router.push('/posts/7')
    await flushPromises()
    const beforeBack = api.count(POSTS)
    router.back()
    await flushPromises()

    expect(beforeBack).toBe(2)
    expect(input(view).element.value).toBe('달리기')
    expect(view.text()).toContain('글 1개를 찾았어요')

    await view.get('[aria-label="검색어 지우기"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/')
    expect(input(view).element.value).toBe('')
    expect(view.text()).toContain('방금 올라온 글')
  })

  it('늦게 온 이전 검색 결과는 무시한다', async () => {
    const slow = deferred<object>()
    api.on(POSTS, (req) =>
      req.params.keyValue === '먼저' ? slow.promise : pageOf([post(2, { title: '나중 결과' })]),
    )
    const { view } = await open('/')
    await search(view, '먼저')
    await search(view, '나중')

    slow.resolve(pageOf([post(1, { title: '먼저 결과' })]))
    await flushPromises()

    expect(view.get('ol').text()).toContain('나중 결과')
  })

  it('없는 페이지 주소면 마지막 페이지를 보여준다', async () => {
    api.on(POSTS, (req) => (Number(req.params.page) > 2 ? pageOf([], 11, 2, 9) : pageOf([post(11)], 11, 2, 2)))
    const { view, router } = await open('/?keyValue=글&page=9')

    expect(router.currentRoute.value.query.page).toBe('2')
    expect(view.text()).toContain('글 11개를 찾았어요')
  })

  it('찾은 글이 없으면 없다고 알린다', async () => {
    serve([])
    const { view } = await open('/?keyValue=없는말')

    expect(view.text()).toContain('찾은 글이 없어요')
  })

  it('불러오지 못하면 알리고, 다시 시도할 수 있다', async () => {
    api.on(POSTS, () => ({ status: 500, code: '9999' }))
    const { view } = await open('/')
    expect(view.text()).toContain('글을 불러오지 못했습니다')

    serve([])
    await view.findAll('button').find((b) => b.text() === '다시 시도')!.trigger('click')
    await flushPromises()

    expect(view.get('ol').text()).toContain('새 글')
  })
})
