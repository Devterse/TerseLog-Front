import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import OAuthCallbackView from '@/views/OAuthCallbackView.vue'
import { useAuthStore } from '@/stores/auth'
import { createFakeApi, makeUser } from '@/test/fakeApi'

const LOGIN = 'POST /api/v1/auth/oauth/google/login'
const SIGNUP = 'POST /api/v1/auth/oauth/signup'
const WITHDRAW = 'POST /api/v1/auth/oauth/google/withdraw'
const ME = 'GET /api/v1/users/me'

let api: ReturnType<typeof createFakeApi>

beforeEach(() => {
  setActivePinia(createPinia())
  sessionStorage.clear()
  api = createFakeApi()
  api.on(ME, () => ({ data: makeUser() }))
})

const remember = (intent: object) => sessionStorage.setItem('terselog-oauth', JSON.stringify(intent))

async function open(query: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: {} },
      { path: '/oauth/callback/:provider', component: {} },
      { path: '/:path(.*)*', component: {} },
    ],
  })
  await router.push(`/oauth/callback/google${query}`)
  const view = mount(OAuthCallbackView, { global: { plugins: [router] } })
  await flushPromises()
  return { view, router }
}

describe('OAuthCallbackView', () => {
  it('이미 가입한 사람이면 로그인하고 보던 화면으로 돌아간다', async () => {
    remember({ purpose: 'login', redirect: '/posts/7' })
    api.on(LOGIN, () => ({ data: { accessToken: 'token', signupToken: null, email: null } }))

    const { router } = await open('?code=c1&state=s1')

    expect(api.requests[0].body).toEqual({ code: 'c1', state: 's1' })
    expect(useAuthStore().isAuthenticated).toBe(true)
    expect(router.currentRoute.value.fullPath).toBe('/posts/7')
  })

  it('처음 온 사람은 닉네임과 나이 확인을 모두 채워야 가입 요청을 보낸다', async () => {
    api.on(LOGIN, () => ({ data: { accessToken: null, signupToken: 'st', email: 'new@example.com' } }))
    api.on(SIGNUP, () => ({ status: 201, data: { accessToken: 'token' } }))
    const { view, router } = await open('?code=c&state=s')

    expect(view.text()).toContain('new@example.com')
    expect(router.currentRoute.value.fullPath).toBe('/oauth/callback/google') // 쓴 코드를 주소에 남기지 않는다
    await view.get('#oauth-nickname').setValue('새사람')
    await view.get('form').trigger('submit')
    expect(api.count(SIGNUP)).toBe(0)

    for (const box of view.findAll('input[type=checkbox]')) await box.setValue(true)
    await view.get('form').trigger('submit')
    await flushPromises()

    expect(api.requests.find((r) => r.url.endsWith('/signup'))?.body).toEqual({ signupToken: 'st', nickname: '새사람' })
    expect(useAuthStore().isAuthenticated).toBe(true)
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('닉네임이 겹치면 입력을 유지한 채 이유를 보여준다', async () => {
    api.on(LOGIN, () => ({ data: { accessToken: null, signupToken: 'st', email: 'new@example.com' } }))
    api.on(SIGNUP, () => ({ status: 409, code: 'u012', message: '이미 사용 중인 닉네임입니다.' }))
    const { view } = await open('?code=c&state=s')
    await view.get('#oauth-nickname').setValue('겹침')
    for (const box of view.findAll('input[type=checkbox]')) await box.setValue(true)

    await view.get('form').trigger('submit')
    await flushPromises()

    expect(view.get('[role=alert]').text()).toBe('이미 사용 중인 닉네임입니다.')
    expect(view.get<HTMLInputElement>('#oauth-nickname').element.value).toBe('겹침')
  })

  it('구글 화면에서 취소하면 서버를 부르지 않고 취소했다고 알린다', async () => {
    const { view } = await open('?error=access_denied&state=s')

    expect(view.get('[role=alert]').text()).toBe('로그인을 취소했습니다.')
    expect(api.requests).toHaveLength(0)
  })

  it('인증하지 않은 같은 이메일의 계정이 있으면 비밀번호 찾기로 안내한다', async () => {
    api.on(LOGIN, () => ({ status: 409, code: 'a034', message: '이메일 인증이 끝나지 않았습니다.' }))

    const { view } = await open('?code=c&state=s')

    expect(view.find('a[href="/password-reset"]').exists()).toBe(true)
  })

  it('탈퇴하려고 다녀왔으면 로그인이 아니라 탈퇴를 요청하고 세션을 지운다', async () => {
    remember({ purpose: 'withdraw', redirect: '/' })
    const auth = useAuthStore()
    auth.accessToken = 'token'
    auth.user = makeUser({ hasPassword: false })
    api.on(WITHDRAW, () => ({}))

    const { router } = await open('?code=c&state=s')

    expect(api.count(WITHDRAW)).toBe(1)
    expect(api.requests[0].authorization).toBe('Bearer token')
    expect(auth.isAuthenticated).toBe(false)
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('다른 구글 계정을 골라 탈퇴가 거부되면 로그인 상태를 유지한다', async () => {
    remember({ purpose: 'withdraw', redirect: '/' })
    const auth = useAuthStore()
    auth.accessToken = 'token'
    auth.user = makeUser({ hasPassword: false })
    api.on(WITHDRAW, () => ({ status: 403, code: 'a038', message: '연결된 계정이 아닙니다.' }))

    const { view } = await open('?code=c&state=s')

    expect(view.get('[role=alert]').text()).toBe('연결된 계정이 아닙니다.')
    expect(auth.isAuthenticated).toBe(true)
  })
})
