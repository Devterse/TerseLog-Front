import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { h, KeepAlive } from 'vue'
import AdminUsersPanel from '@/components/admin/AdminUsersPanel.vue'
import { createFakeApi } from '@/test/fakeApi'

const LIST = 'GET /api/v1/users'

let api: ReturnType<typeof createFakeApi>
let failing: boolean

function pageOf(page: number) {
  const user = { id: page, email: `u${page}@test.com`, nickname: `회원${page}`, roles: ['USER'], emailVerified: true, hasPassword: true }
  return { content: [user], page, size: 15, totalElements: 30, totalPages: 2, first: page === 1, last: page === 2 }
}

beforeEach(() => {
  setActivePinia(createPinia())
  failing = false
  api = createFakeApi()
  api.on(LIST, (req) => (failing ? { status: 503 } : { data: pageOf(Number(req.params.page)) }))
})

// 목록은 관리자 화면의 KeepAlive 안에서 열릴 때 불러온다
async function open() {
  const view = mount({ render: () => h(KeepAlive, null, { default: () => h(AdminUsersPanel) }) })
  await flushPromises()
  return view
}

async function retry(view: Awaited<ReturnType<typeof open>>) {
  await view.findAll('button').find((b) => b.text() === '다시 시도')!.trigger('click')
  await flushPromises()
}

describe('관리자 회원 목록', () => {
  it('다음 페이지를 못 불러와도 보던 목록이 남고, 다시 시도하면 그 페이지를 보여준다', async () => {
    const view = await open()
    failing = true
    await view.get('[aria-label="2 페이지"]').trigger('click')
    await flushPromises()

    expect(view.find('[role="alert"]').exists()).toBe(true)
    expect(view.get('tbody').text()).toContain('회원1')
    expect(view.find('[aria-label="2 페이지"]').exists()).toBe(true)

    failing = false
    await retry(view)

    expect(view.find('[role="alert"]').exists()).toBe(false)
    expect(view.get('tbody').text()).toContain('회원2')
  })

  it('처음부터 못 불러오면 다시 시도로 목록을 불러온다', async () => {
    failing = true
    const view = await open()
    expect(view.find('table').exists()).toBe(false)

    failing = false
    await retry(view)

    expect(view.get('tbody').text()).toContain('회원1')
  })
})
