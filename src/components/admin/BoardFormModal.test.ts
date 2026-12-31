import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, expect, it } from 'vitest'
import BoardFormModal from '@/components/admin/BoardFormModal.vue'
import { createFakeApi } from '@/test/fakeApi'
import type { BoardResponse } from '@/types/api'

const travel: BoardResponse = { id: 2, name: '여행', description: '다녀온 곳', writePermission: 'USER', icon: 'PLANE' }

let api: ReturnType<typeof createFakeApi>
let modal: VueWrapper

beforeEach(() => {
  setActivePinia(createPinia())
  api = createFakeApi()
  api.on('GET /api/v1/boards', () => ({ data: [] }))
  api.on('POST /api/v1/boards', () => ({ status: 201, data: 9 }))
  api.on('PUT /api/v1/boards/2', () => ({}))
})
afterEach(() => modal.unmount())

async function open(board: BoardResponse | null) {
  modal = mount(BoardFormModal, { props: { open: false, board }, global: { stubs: { teleport: true } } })
  await modal.setProps({ open: true })
}
const checked = () => modal.get<HTMLInputElement>('input[type="radio"]:checked').element.value
async function save() {
  await modal.get('form').trigger('submit')
  await flushPromises()
  return api.requests.find((r) => r.method !== 'GET')?.body
}

it('새 게시판은 폴더가 골라져 있고, 고른 아이콘으로 등록한다', async () => {
  await open(null)
  expect(checked()).toBe('FOLDER')
  await modal.get('#board-name').setValue('요리')
  await modal.get('#board-desc').setValue('해 먹은 것')
  await modal.get('input[value="FOOD"]').setValue()

  expect(await save()).toEqual({ name: '요리', description: '해 먹은 것', writePermission: 'USER', icon: 'FOOD' })
})

it('수정할 때는 지금 아이콘이 골라져 있고, 바꾸지 않으면 그대로 보낸다', async () => {
  await open(travel)
  expect(checked()).toBe('PLANE')

  expect(await save()).toMatchObject({ name: '여행', icon: 'PLANE' })
})
