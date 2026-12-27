import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import LoginView from '@/views/LoginView.vue'
import { createFakeApi } from '@/test/fakeApi'

const LOGIN = 'POST /api/v1/auth/login'

let api: ReturnType<typeof createFakeApi>

beforeEach(() => {
  setActivePinia(createPinia())
  api = createFakeApi()
  api.on('GET /api/v1/auth/oauth/providers', () => ({ data: [] }))
})

async function login() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:path(.*)*', name: 'any', component: {} }],
  })
  // LoginView의 링크가 쓰는 이름
  for (const name of ['home', 'signup', 'password-reset', 'verify-email']) {
    router.addRoute({ path: `/${name}`, name, component: {} })
  }
  await router.push('/login')
  const view = mount(LoginView, { global: { plugins: [router] } })
  await view.get('#login-email').setValue(' tester@example.com ')
  await view.get('#login-password').setValue('password1!')
  await view.find('form').trigger('submit')
  await flushPromises()
  return view
}

describe('LoginView', () => {
  it('이메일(앞뒤 공백 제거)과 비밀번호로 로그인을 요청한다', async () => {
    api.on(LOGIN, () => ({ status: 401, code: 'a001', message: '실패' }))

    await login()

    expect(api.requests.find((r) => r.method === 'POST')?.body).toEqual({ email: 'tester@example.com', password: 'password1!' })
  })

  it('이메일 인증을 하지 않은 계정일 때만 인증 메일 다시 받기를 보여준다', async () => {
    api.on(LOGIN, () => ({ status: 403, code: 'a022', message: '이메일 인증이 필요합니다.' }))
    const notVerified = await login()
    expect(notVerified.get('[role=alert] a').attributes('href')).toBe('/verify-email')

    api.on(LOGIN, () => ({ status: 401, code: 'a001', message: '실패' }))
    const wrongPassword = await login()
    expect(wrongPassword.find('a[href="/verify-email"]').exists()).toBe(false)
  })

  it('서버 오류면 오류 번호를 함께 보여준다', async () => {
    api.on(LOGIN, () => ({ status: 500, code: '9999', message: '서버 오류', traceId: 'abc123' }))

    const view = await login()

    expect(view.find('[role=alert]').text()).toContain('오류 번호: abc123')
  })

  it('비밀번호가 틀리면 문구만 보여준다', async () => {
    api.on(LOGIN, () => ({ status: 401, code: 'a001', message: '로그인 정보가 맞지 않습니다.', traceId: 'abc123' }))

    const view = await login()

    expect(view.find('[role=alert]').text()).toBe('로그인 정보가 맞지 않습니다.')
  })
})
