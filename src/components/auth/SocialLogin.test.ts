import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import SocialLogin from '@/components/auth/SocialLogin.vue'
import { createFakeApi } from '@/test/fakeApi'

const PROVIDERS = 'GET /api/v1/auth/oauth/providers'
const START = 'POST /api/v1/auth/oauth/google/start'

let api: ReturnType<typeof createFakeApi>

beforeEach(() => {
  setActivePinia(createPinia())
  sessionStorage.clear()
  api = createFakeApi()
})

async function render() {
  const view = mount(SocialLogin, { props: { redirect: '/posts/1' } })
  await flushPromises()
  return view
}

describe('SocialLogin', () => {
  it('서버에 설정된 제공자의 버튼만 보여준다', async () => {
    api.on(PROVIDERS, () => ({ data: ['GOOGLE'] }))

    const view = await render()

    expect(view.findAll('button').map((b) => b.attributes('aria-label'))).toEqual(['구글로 계속하기'])
  })

  it('설정된 제공자가 없거나, 목록을 못 받으면(이 기능이 없는 예전 서버 포함) 아무것도 그리지 않는다', async () => {
    api.on(PROVIDERS, () => ({ data: [] }))
    expect((await render()).text()).toBe('')

    api.on(PROVIDERS, () => ({ status: 404, code: '1002' }))
    expect((await render()).text()).toBe('')
  })

  it('시작하지 못하면 이유를 보여주고 다시 누를 수 있다', async () => {
    api.on(PROVIDERS, () => ({ data: ['GOOGLE'] }))
    api.on(START, () => ({ status: 429, code: 'a037', message: '요청이 너무 많습니다.' }))
    const view = await render()

    await view.get('button').trigger('click')
    await flushPromises()

    expect(view.get('[role=alert]').text()).toBe('요청이 너무 많습니다.')
    expect(view.get('button').attributes('disabled')).toBeUndefined()
  })

  it('이동할 주소가 http(s)가 아니면 열지 않는다', async () => {
    api.on(PROVIDERS, () => ({ data: ['GOOGLE'] }))
    api.on(START, () => ({ data: { authorizationUrl: 'javascript:alert(1)' } }))
    const view = await render()

    await view.get('button').trigger('click')
    await flushPromises()

    expect(view.get('[role=alert]').text()).toBe('이동할 주소가 올바르지 않습니다.')
    expect(sessionStorage.length).toBe(0)
  })
})
