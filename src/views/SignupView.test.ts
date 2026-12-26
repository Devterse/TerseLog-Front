import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import SignupView from '@/views/SignupView.vue'
import { createFakeApi } from '@/test/fakeApi'

const JOIN = 'POST /api/v1/users'

let api: ReturnType<typeof createFakeApi>

beforeEach(() => {
  setActivePinia(createPinia())
  api = createFakeApi()
})

async function signup() {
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
  await view.get('form').trigger('submit')
  await flushPromises()
  return view
}

describe('SignupView', () => {
  it('이메일·닉네임·비밀번호만으로 가입하고 인증 메일을 안내한다', async () => {
    api.on(JOIN, () => ({ status: 201, data: 1 }))

    const view = await signup()

    expect(api.requests[0].body).toEqual({
      email: 'new@example.com',
      nickname: '새회원',
      password: 'password1',
    })
    expect(view.text()).toContain('new@example.com 주소로 이메일 인증 링크를 발송했습니다.')
  })

  it('이미 가입된 이메일이면 서버의 안내를 보여주고 입력을 유지한다', async () => {
    api.on(JOIN, () => ({ status: 409, code: 'u008', message: '이미 가입된 이메일입니다.' }))

    const view = await signup()

    expect(view.get('[role=alert]').text()).toContain('이미 가입된 이메일입니다.')
    expect(view.get<HTMLInputElement>('#signup-email').element.value).toBe('new@example.com')
  })
})
