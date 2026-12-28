import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import DraftsView from '@/views/DraftsView.vue'
import router from '@/router'
import { createFakeApi } from '@/test/fakeApi'

const LIST = 'GET /api/v1/drafts'
const REMOVE = 'DELETE /api/v1/drafts/5'
const drafts = [
  { id: 5, title: '쓰던 글', preview: '앞부분', boardId: 2, boardName: '개발', updateAt: '2026-12-28T01:00:00Z' },
  { id: 4, title: '', preview: '', boardId: null, boardName: null, updateAt: '2026-12-27T01:00:00Z' },
]

let api: ReturnType<typeof createFakeApi>
const confirm = vi.fn()

beforeEach(() => {
  setActivePinia(createPinia())
  api = createFakeApi()
  api.on(LIST, () => ({ data: drafts }))
  confirm.mockReset().mockReturnValue(true)
  vi.stubGlobal('confirm', confirm)
})

async function open() {
  const view = mount(DraftsView, { global: { plugins: [router] } })
  await flushPromises()
  return view
}

describe('임시저장 목록', () => {
  it('제목이나 게시판이 없는 글도 이어 쓰는 화면으로 연결한다', async () => {
    const view = await open()

    expect(view.findAll('li a').map((a) => a.attributes('href'))).toEqual([
      '/boards/2/write?draft=5',
      '/boards/write?draft=4',
    ])
    expect(view.text()).toContain('제목 없음')
    expect(view.text()).toContain('게시판 미정')
  })

  it('삭제를 취소하면 지우지 않는다', async () => {
    confirm.mockReturnValue(false)
    const view = await open()

    await view.get('[aria-label="쓰던 글 삭제"]').trigger('click')
    await flushPromises()

    expect(api.count(REMOVE)).toBe(0)
  })

  it('삭제하면 목록에서 사라진다', async () => {
    let left = drafts
    api.on(LIST, () => ({ data: left }))
    api.on(REMOVE, () => {
      left = drafts.slice(1)
      return {}
    })
    const view = await open()

    await view.get('[aria-label="쓰던 글 삭제"]').trigger('click')
    await flushPromises()

    expect(view.text()).not.toContain('쓰던 글')
    expect(view.findAll('li')).toHaveLength(1)
  })

  it('비었을 때와 불러오지 못했을 때를 구분해 알린다', async () => {
    api.on(LIST, () => ({ data: [] }))
    expect((await open()).text()).toContain('임시저장한 글이 없습니다')

    api.on(LIST, () => ({ status: 500 }))
    expect((await open()).text()).toContain('불러오지 못했습니다')
  })
})
