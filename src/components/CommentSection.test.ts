import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CommentSection from '@/components/CommentSection.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { createFakeApi, deferred, makeUser } from '@/test/fakeApi'
import type { CommentResponse, PageResponse } from '@/types/api'

const LIST = 'GET /api/v1/posts/1/comments'
const CREATE = 'POST /api/v1/posts/1/comments'
const REPLIES = 'GET /api/v1/posts/1/comments/10/replies'

let pinia: Pinia
let api: ReturnType<typeof createFakeApi>

beforeEach(() => {
  pinia = createPinia()
  setActivePinia(pinia)
  api = createFakeApi()
  const auth = useAuthStore()
  auth.accessToken = 'token'
  auth.user = makeUser()
})

function comment(id: number, content: string, overrides: Partial<CommentResponse> = {}): CommentResponse {
  return {
    id,
    postId: 1,
    parentId: null,
    content,
    user: { id: 1, nickname: '테스터' },
    deleted: false,
    replyCount: 0,
    createAt: '2026-01-01T00:00:00',
    updateAt: '2026-01-01T00:00:00',
    ...overrides,
  }
}

function page(content: CommentResponse[], number = 1, totalPages = 1): { data: PageResponse<CommentResponse> } {
  return {
    data: { content, page: number, size: 20, totalElements: content.length, totalPages, first: number === 1, last: number === totalPages },
  }
}

async function render() {
  const wrapper = mount(CommentSection, {
    props: { postId: 1, commentCount: 1 },
    global: { plugins: [pinia], stubs: { RouterLink: true } },
  })
  await flushPromises()
  return wrapper
}

async function click(wrapper: VueWrapper, label: string) {
  const button = wrapper
    .findAll('button')
    .find((b) => b.text() === label || b.attributes('aria-label') === label)
  if (!button) throw new Error(`버튼이 없음: ${label}`)
  await button.trigger('click')
  await flushPromises()
}

const toasts = () => useToastStore().items.map((t) => t.message)

describe('댓글 목록', () => {
  it('조회에 실패하면 목록 자리에 오류를 보여주고 다시 시도할 수 있다', async () => {
    api.on(LIST, () => ({ status: 500, message: '서버 오류' }))
    const section = await render()
    expect(section.text()).toContain('서버 오류')

    api.on(LIST, () => page([comment(10, '첫 댓글')]))
    await click(section, '다시 시도')

    expect(section.text()).toContain('첫 댓글')
    expect(section.text()).not.toContain('서버 오류')
  })

  it('다른 글로 바뀌면 그 글의 댓글을 보여주고, 늦게 온 이전 글의 댓글은 무시한다', async () => {
    const previous = deferred<object>()
    api.on(LIST, () => previous.promise)
    api.on('GET /api/v1/posts/2/comments', () => page([comment(20, '둘째 글 댓글')]))
    const section = await render()

    await section.setProps({ postId: 2 })
    await flushPromises()
    previous.resolve(page([comment(10, '첫 글 댓글')]))
    await flushPromises()

    expect(section.text()).toContain('둘째 글 댓글')
    expect(section.text()).not.toContain('첫 글 댓글')
  })
})

describe('댓글 등록', () => {
  it('앞뒤 공백을 뺀 내용을 보내고, 1페이지를 다시 불러온 뒤 글에 알린다', async () => {
    api.on(LIST, (req) => page([comment(10, '댓글')], Number(req.params.page), 2))
    api.on(CREATE, () => ({ data: 11 }))
    const section = await render()
    await click(section, '2')

    await section.get('textarea').setValue('  새 댓글  ')
    await click(section, '등록')

    expect(api.requests.find((r) => r.method === 'POST')?.body).toEqual({ content: '새 댓글' })
    expect(api.requests.at(-1)?.params.page).toBe(1)
    expect(section.get('textarea').element.value).toBe('')
    expect(section.emitted('updated')).toHaveLength(1)
  })

  it('실패하면 입력한 내용을 유지하고 글에 알리지 않는다', async () => {
    api.on(LIST, () => page([]))
    api.on(CREATE, () => ({ status: 500, message: '등록 실패' }))
    const section = await render()

    await section.get('textarea').setValue('새 댓글')
    await click(section, '등록')

    expect(section.get('textarea').element.value).toBe('새 댓글')
    expect(toasts()).toContain('등록 실패')
    expect(section.emitted('updated')).toBeUndefined()
  })
})

describe('답글', () => {
  beforeEach(() => {
    api.on(LIST, () => page([comment(10, '부모 댓글', { replyCount: 1 })]))
    api.on(REPLIES, () => page([comment(100, '첫 답글', { parentId: 10 })]))
  })

  it('펼치면 불러오고 숨기면 감춘다', async () => {
    const section = await render()
    expect(api.count(REPLIES)).toBe(0)

    await click(section, '답글 1개')
    expect(section.text()).toContain('첫 답글')

    await click(section, '답글 숨기기')
    expect(section.text()).not.toContain('첫 답글')
  })

  it('조회에 실패하면 그 자리에서 다시 시도할 수 있다', async () => {
    api.on(REPLIES, () => ({ status: 500, message: '답글 오류' }))
    const section = await render()
    await click(section, '답글 1개')
    expect(section.text()).toContain('답글 오류')

    api.on(REPLIES, () => page([comment(100, '첫 답글', { parentId: 10 })]))
    await click(section, '다시 시도')

    expect(section.text()).toContain('첫 답글')
  })

  it('부모 댓글 id와 함께 등록하고, 답글 목록을 펼친 뒤 글에 알린다', async () => {
    api.on(CREATE, () => ({ data: 101 }))
    const section = await render()

    await click(section, '답글 달기')
    await section.get('[aria-label="답글 쓰기"]').setValue('새 답글')
    await click(section, '답글 등록')

    expect(api.requests.find((r) => r.method === 'POST')?.body).toEqual({ content: '새 답글', parentId: 10 })
    expect(section.find('[aria-label="답글 쓰기"]').exists()).toBe(false)
    expect(section.text()).toContain('첫 답글')
    expect(section.emitted('updated')).toHaveLength(1)
  })

  // 답글은 오래된 순이라 새 답글은 마지막 페이지에 있다
  it('답글이 여러 페이지면 등록한 뒤 새 답글이 있는 마지막 페이지를 보여준다', async () => {
    let created = false
    api.on(REPLIES, (req) => {
      if (Number(req.params.page) === 2) return page([comment(121, '새 답글', { parentId: 10 })], 2, 2)
      return page([comment(100, '첫 답글', { parentId: 10 })], 1, created ? 2 : 1)
    })
    api.on(CREATE, () => {
      created = true
      return { data: 121 }
    })
    const section = await render()

    await click(section, '답글 달기')
    await section.get('[aria-label="답글 쓰기"]').setValue('새 답글')
    await click(section, '답글 등록')

    expect(section.text()).toContain('새 답글')
  })

  it('답글을 수정하면 답글 목록만 다시 불러온다', async () => {
    api.on('PUT /api/v1/posts/1/comments/100', () => ({}))
    const section = await render()
    await click(section, '답글 1개')

    await click(section, '답글 수정')
    const field = section.get<HTMLTextAreaElement>('textarea[aria-label="답글 수정"]')
    expect(field.element.value).toBe('첫 답글')
    await field.setValue('고친 답글')
    await click(section, '저장')

    expect(api.requests.find((r) => r.method === 'PUT')?.body).toEqual({ content: '고친 답글' })
    expect(api.count(REPLIES)).toBe(2)
    expect(api.count(LIST)).toBe(1)
  })
})

describe('수정·삭제', () => {
  beforeEach(() => {
    api.on(LIST, () => page([comment(10, '내 댓글')]))
  })

  it('수정을 취소하면 요청하지 않고 원래 내용을 보여준다', async () => {
    const section = await render()

    await click(section, '댓글 수정')
    await section.get('textarea[aria-label="댓글 수정"]').setValue('바꾸다 만 내용')
    await click(section, '취소')

    expect(section.text()).toContain('내 댓글')
    expect(api.requests.every((r) => r.method === 'GET')).toBe(true)
  })

  it('확인하면 삭제하고 목록을 다시 불러온 뒤 글에 알린다', async () => {
    vi.stubGlobal('confirm', () => true)
    api.on('DELETE /api/v1/posts/1/comments/10', () => ({}))
    const section = await render()

    await click(section, '댓글 삭제')

    expect(api.count(LIST)).toBe(2)
    expect(section.emitted('updated')).toHaveLength(1)
  })

  it('답글을 지워도 부모 댓글이 남아 있으면 답글 목록을 다시 불러온다', async () => {
    vi.stubGlobal('confirm', () => true)
    api.on(LIST, () => page([comment(10, '부모 댓글', { replyCount: 2 })]))
    api.on(REPLIES, () => page([comment(100, '지울 답글', { parentId: 10 }), comment(101, '남는 답글', { parentId: 10 })]))
    api.on('DELETE /api/v1/posts/1/comments/100', () => {
      api.on(REPLIES, () => page([comment(101, '남는 답글', { parentId: 10 })]))
      return {}
    })
    const section = await render()
    await click(section, '답글 2개')

    await click(section, '답글 삭제')

    expect(section.text()).toContain('남는 답글')
    expect(section.text()).not.toContain('지울 답글')
  })

  it.each([
    ['남은 답글이 있으면 보던 페이지에 머문다', [comment(122, '2페이지 답글', { parentId: 10 })], '2페이지 답글'],
    ['그 페이지가 비면 앞 페이지를 보여준다', [], '1페이지 답글'],
  ])('답글 2페이지에서 지운 뒤 %s', async (_name, rest, expected) => {
    vi.stubGlobal('confirm', () => true)
    const removed = comment(121, '지울 답글', { parentId: 10 })
    let second = [removed, ...rest]
    api.on(LIST, () => page([comment(10, '부모 댓글', { user: null, deleted: true, replyCount: 22 })]))
    api.on(REPLIES, (req) => {
      const totalPages = second.length ? 2 : 1
      return Number(req.params.page) === 2
        ? page(second, 2, totalPages)
        : page([comment(100, '1페이지 답글', { parentId: 10 })], 1, totalPages)
    })
    api.on('DELETE /api/v1/posts/1/comments/121', () => {
      second = rest
      return {}
    })
    const section = await render()
    await click(section, '답글 22개')
    await click(section, '2')

    await click(section, '답글 삭제')

    expect(section.text()).toContain(expected)
    expect(section.text()).not.toContain('지울 답글')
  })

  // 백엔드는 삭제 표시된 댓글의 마지막 답글이 지워지면 그 댓글도 함께 지운다
  it('답글을 지워 부모 댓글도 목록에서 사라지면 그 답글을 다시 조회하지 않는다', async () => {
    vi.stubGlobal('confirm', () => true)
    api.on(LIST, () => page([comment(10, '', { deleted: true, user: null, replyCount: 1 })]))
    api.on(REPLIES, () => page([comment(100, '마지막 답글', { parentId: 10 })]))
    api.on('DELETE /api/v1/posts/1/comments/100', () => {
      api.on(LIST, () => page([]))
      api.on(REPLIES, () => ({ status: 404, message: '등록된 댓글이 없습니다.' }))
      return {}
    })
    const section = await render()
    await click(section, '답글 1개')

    await click(section, '답글 삭제')

    expect(toasts()).toEqual(['댓글이 삭제되었습니다.'])
    expect(api.count(REPLIES)).toBe(1)
    expect(section.emitted('updated')).toHaveLength(1)
  })

  it('마지막 페이지에 하나 남은 댓글을 지우면 앞 페이지를 보여준다', async () => {
    vi.stubGlobal('confirm', () => true)
    api.on(LIST, (req) =>
      Number(req.params.page) === 1 ? page([comment(10, '앞 페이지 댓글')], 1, 2) : page([comment(30, '하나 남은 댓글')], 2, 2),
    )
    api.on('DELETE /api/v1/posts/1/comments/30', () => {
      // 없어진 페이지를 조회하면 백엔드는 빈 목록을 200으로 준다
      api.on(LIST, (req) => (Number(req.params.page) === 1 ? page([comment(10, '앞 페이지 댓글')]) : page([], 2, 1)))
      return {}
    })
    const section = await render()
    await click(section, '2')
    expect(section.text()).toContain('하나 남은 댓글')

    await click(section, '댓글 삭제')

    expect(section.text()).toContain('앞 페이지 댓글')
    expect(section.text()).not.toContain('아직 등록된 댓글이 없습니다')
    expect(section.emitted('updated')).toHaveLength(1)
  })

  it('확인 창에서 취소하면 삭제하지 않는다', async () => {
    vi.stubGlobal('confirm', () => false)
    const section = await render()

    await click(section, '댓글 삭제')

    expect(api.requests.every((r) => r.method === 'GET')).toBe(true)
  })
})
