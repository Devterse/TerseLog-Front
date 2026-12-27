import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import SignupView from '@/views/SignupView.vue'
import { createFakeApi } from '@/test/fakeApi'

const JOIN = 'POST /api/v1/users'
const RESEND = 'POST /api/v1/auth/email-verification'

let api: ReturnType<typeof createFakeApi>

const posts = () => api.requests.filter((r) => r.method === 'POST')

beforeEach(() => {
  setActivePinia(createPinia())
  api = createFakeApi()
  api.on('GET /api/v1/auth/oauth/providers', () => ({ data: [] }))
})

async function signup({ agree = true } = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:path(.*)*', component: {} }],
  })
  await router.push('/signup')
  const view = mount(SignupView, { global: { plugins: [router] } })
  await view.get('#signup-email').setValue('new@example.com')
  await view.get('#signup-nickname').setValue('새회원')
  await view.get('#signup-password').setValue('password1')
  await view.get('#signup-password-confirm').setValue('password1')
  if (agree) {
    for (const box of view.findAll('[type=checkbox]')) await box.setValue(true)
  }
  await view.get('form').trigger('submit')
  await flushPromises()
  return view
}

describe('SignupView', () => {
  it('이메일·닉네임·비밀번호만으로 가입하고 인증 메일을 안내한다', async () => {
    api.on(JOIN, () => ({ status: 201, data: 1 }))

    const view = await signup()

    expect(posts()[0].body).toEqual({
      email: 'new@example.com',
      nickname: '새회원',
      password: 'password1',
    })
    expect(view.text()).toContain('new@example.com 주소로 이메일 인증 링크를 발송했습니다.')
  })

  it('가입 완료 화면에서 이메일을 다시 입력하지 않고 인증 메일을 다시 받는다', async () => {
    api.on(JOIN, () => ({ status: 201, data: 1 }))
    api.on(RESEND, () => ({ code: 'a023' }))

    const view = await signup()
    await view.get('button').trigger('click')
    await flushPromises()

    expect(posts()[1].body).toEqual({ email: 'new@example.com' })
    expect(view.text()).toContain('인증 메일을 다시 요청했습니다.')
  })

  it('다시 받기가 횟수 제한에 걸리면 서버의 안내를 보여준다', async () => {
    api.on(JOIN, () => ({ status: 201, data: 1 }))
    api.on(RESEND, () => ({ status: 429, code: 'a026', message: '요청이 너무 많습니다.' }))

    const view = await signup()
    await view.get('button').trigger('click')
    await flushPromises()

    expect(view.get('[role=alert]').text()).toContain('요청이 너무 많습니다.')
  })

  it('약관 동의와 나이 확인을 하지 않으면 가입을 요청하지 않고 이유를 알린다', async () => {
    const view = await signup({ agree: false })

    expect(posts()).toEqual([])
    expect(view.text()).toContain('이용약관에 동의해야 가입할 수 있습니다.')
    expect(view.text()).toContain('만 14세 이상만 가입할 수 있습니다.')
    expect(view.get<HTMLInputElement>('#signup-email').element.value).toBe('new@example.com')
  })

  it('이미 가입된 이메일이면 서버의 안내를 보여주고 입력을 유지한다', async () => {
    api.on(JOIN, () => ({ status: 409, code: 'u008', message: '이미 가입된 이메일입니다.' }))

    const view = await signup()

    expect(view.get('[role=alert]').text()).toContain('이미 가입된 이메일입니다.')
    expect(view.get<HTMLInputElement>('#signup-email').element.value).toBe('new@example.com')
  })
})
