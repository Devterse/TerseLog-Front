import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import BoardView from '@/views/BoardView.vue'
import { createFakeApi } from '@/test/fakeApi'
import type { PostSummaryResponse } from '@/types/api'

const POSTS = 'GET /api/v1/boards/1/posts'
const board = { id: 1, name: '개발', description: '', writePermission: 'USER' as const, icon: 'FOLDER' as const }

let api: ReturnType<typeof createFakeApi>

beforeEach(() => {
  setActivePinia(createPinia())
  api = createFakeApi()
  api.on('GET /api/v1/boards', () => ({ data: [board] }))
})

function post(id: number): PostSummaryResponse {
  return {
    id,
    title: `글 ${id}`,
    preview: '',
    visibility: 'PUBLIC',
    viewCnt: 0,
    commentCnt: 0,
    board,
    user: { id: 1, nickname: '테스터' },
    createAt: '2026-01-01T00:00:00',
    updateAt: '2026-01-01T00:00:00',
  }
}

// 글이 totalPages 페이지만큼 있는 게시판. 없는 페이지를 조회하면 백엔드는 빈 목록을 200으로 준다
function boardWith(totalPages: number) {
  api.on(POSTS, (req) => {
    const page = Number(req.params.page)
    if (page > 2147483647) return { status: 400, code: '1001', message: '입력값이 올바르지 않습니다.' }
    const content = page <= totalPages ? [post(page)] : []
    return {
      data: { content, page, size: 10, totalElements: totalPages, totalPages, first: page === 1, last: page >= totalPages },
    }
  })
}

async function open(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: BoardView },
      { path: '/boards/:boardId', name: 'board', component: BoardView },
      { path: '/posts/:postId', name: 'post-detail', component: {} },
      { path: '/boards/:boardId/write', name: 'post-create', component: {} },
    ],
  })
  await router.push(path)
  const view = mount(BoardView, { global: { plugins: [router] } })
  await flushPromises()
  return { view, router }
}

describe('없는 페이지 주소', () => {
  it('글이 있으면 마지막 페이지를 보여주고 주소도 맞춘다', async () => {
    boardWith(3)

    const { view, router } = await open('/boards/1?page=999&sortType=HITS')

    expect(view.text()).toContain('글 3')
    expect(view.text()).not.toContain('아직 게시글이 없습니다')
    expect(router.currentRoute.value.query).toEqual({ page: '3', sortType: 'HITS' })
  })

  it.each(['2147483648', '99999999999999999999'])('백엔드가 받을 수 없는 큰 번호(%s)여도 마지막 페이지를 보여준다', async (page) => {
    boardWith(3)

    const { view, router } = await open(`/boards/1?page=${page}`)

    expect(view.text()).toContain('글 3')
    expect(router.currentRoute.value.query.page).toBe('3')
  })

  it('빈 게시판이면 글이 없다고 안내한다', async () => {
    boardWith(0)

    const { view } = await open('/boards/1?page=999')

    expect(view.text()).toContain('아직 게시글이 없습니다')
    expect(api.count(POSTS)).toBe(2)
  })

  it('검색 결과가 없으면 검색 결과가 없다고 안내한다', async () => {
    boardWith(0)

    const { view, router } = await open('/boards/1?page=999&keyValue=없는말')

    expect(view.text()).toContain('검색 결과가 없습니다')
    expect(router.currentRoute.value.query.keyValue).toBe('없는말')
  })
})

describe('검색어를 치고 제출하지 않았을 때', () => {
  const lastList = () => api.requests.filter((r) => r.url === '/api/v1/boards/1/posts').at(-1)

  it.each([
    ['페이지를 옮기면', '[aria-label="2 페이지"]', { keyValue: '스프링', page: '2' }],
    ['정렬을 바꾸면', '[aria-label="정렬 기준"] button:last-child', { keyValue: '스프링', sortType: 'HITS' }],
  ])('%s 제출한 검색어를 유지한다', async (_name, selector, query) => {
    boardWith(3)
    const { view, router } = await open('/boards/1?keyValue=스프링')
    await view.get('[aria-label="검색어"]').setValue('치다 만 말')

    await view.get(selector).trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual(query)
    expect(lastList()?.params.keyValue).toBe('스프링')
  })

  it('검색을 제출하면 새 검색어로 1페이지를 찾는다', async () => {
    boardWith(3)
    const { view, router } = await open('/boards/1?keyValue=스프링&page=2')
    await view.get('[aria-label="검색어"]').setValue('자바')

    await view.get('[role="search"]').trigger('submit')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({ keyValue: '자바' })
    expect(lastList()?.params.keyValue).toBe('자바')
  })
})
