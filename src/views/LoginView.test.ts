import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import LoginView from '@/views/LoginView.vue'
import { useAuthStore } from '@/stores/auth'
import { createFakeApi, makeUser } from '@/test/fakeApi'

const LOGIN = 'POST /api/v1/auth/login'

let api: ReturnType<typeof createFakeApi>

beforeEach(() => {
  setActivePinia(createPinia())
  api = createFakeApi()
  api.on('GET /api/v1/auth/oauth/providers', () => ({ data: [] }))
})

async function open(path = '/login') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:path(.*)*', name: 'any', component: {} }],
  })
  // LoginView의 링크가 쓰는 이름
  for (const name of ['home', 'signup', 'password-reset', 'verify-email']) {
    router.addRoute({ path: `/${name}`, name, component: {} })
  }
  await router.push(path)
  const view = mount(LoginView, { global: { plugins: [router] } })
  return { view, router }
}

async function login() {
  const { view } = await open()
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

  it('눈 모양 버튼으로 입력한 비밀번호를 보고 다시 숨긴다(로그인은 보내지 않는다)', async () => {
    const { view } = await open()
    const password = view.get<HTMLInputElement>('#login-password')
    await password.setValue('password1!')

    await view.get('[aria-label="비밀번호 보기"]').trigger('click')
    expect(password.element.type).toBe('text')
    expect(password.element.value).toBe('password1!')

    await view.get('[aria-label="비밀번호 숨기기"]').trigger('click')
    expect(password.element.type).toBe('password')
    expect(api.count(LOGIN)).toBe(0)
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

  it('서버가 잠깐 멈춰 이 화면으로 왔어도 세션이 복원되면 가려던 화면으로 들어간다', async () => {
    api.on('POST /api/v1/auth/refresh', () => ({ status: 503 }))
    await useAuthStore().initialize()
    // 서버가 돌아왔다. 로그인 화면이 부르는 요청이 성공하면 세션을 다시 복원한다
    api.on('POST /api/v1/auth/refresh', () => ({ data: { accessToken: 'token' } }))
    api.on('GET /api/v1/users/me', () => ({ data: makeUser() }))

    const { router } = await open('/login?redirect=/settings')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/settings')
  })
})
