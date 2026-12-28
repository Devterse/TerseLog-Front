import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import AccountForm from '@/components/settings/AccountForm.vue'
import NicknameForm from '@/components/settings/NicknameForm.vue'
import PasswordForm from '@/components/settings/PasswordForm.vue'
import { useAuthStore } from '@/stores/auth'
import { createFakeApi, deferred, makeUser } from '@/test/fakeApi'

const ME = 'GET /api/v1/users/me'
const NICKNAME = 'PUT /api/v1/users/1'

let pinia: Pinia
let api: ReturnType<typeof createFakeApi>
let auth: ReturnType<typeof useAuthStore>

beforeEach(() => {
  pinia = createPinia()
  setActivePinia(pinia)
  api = createFakeApi()
  auth = useAuthStore()
  auth.accessToken = 'token'
  auth.user = makeUser({ nickname: '예전닉', email: 'old@example.com' })
})

const value = (w: VueWrapper, id: string) => w.get<HTMLInputElement>(id).element.value

describe('NicknameForm', () => {
  const render = () => mount(NicknameForm, { global: { plugins: [pinia] } })

  it('입력 중에 늦게 온 회원 정보가 고친 닉네임을 덮어쓰지 않는다', async () => {
    const me = deferred<object>()
    api.on(ME, () => me.promise)
    const form = render()
    const loading = auth.fetchMe()

    await form.get('#set-nickname').setValue('새닉네임')
    me.resolve({ data: makeUser({ nickname: '예전닉' }) })
    await loading
    await flushPromises()

    expect(value(form, '#set-nickname')).toBe('새닉네임')
  })

  it('고치지 않은 닉네임은 최신 회원 정보로 채운다', async () => {
    api.on(ME, () => ({ data: makeUser({ nickname: '서버닉' }) }))
    const form = render()

    await auth.fetchMe()
    await flushPromises()

    expect(value(form, '#set-nickname')).toBe('서버닉')
  })

  it('저장하면 입력한 값을 보내고 서버의 최신 값을 칸에 반영한다', async () => {
    api.on(NICKNAME, () => ({}))
    api.on(ME, () => ({ data: makeUser({ nickname: '서버가정한닉' }) }))
    const form = render()

    await form.get('#set-nickname').setValue('새닉네임')
    await form.get('form').trigger('submit')
    await flushPromises()

    expect(api.requests[0].body).toEqual({ nickname: '새닉네임' })
    expect(value(form, '#set-nickname')).toBe('서버가정한닉')
  })

  it('저장하는 동안 다시 고친 값은 유지한다', async () => {
    const saving = deferred<object>()
    api.on(NICKNAME, () => saving.promise)
    api.on(ME, () => ({ data: makeUser({ nickname: '첫번째' }) }))
    const form = render()

    await form.get('#set-nickname').setValue('첫번째')
    await form.get('form').trigger('submit')
    await form.get('#set-nickname').setValue('두번째')
    saving.resolve({})
    await flushPromises()

    expect(auth.user?.nickname).toBe('첫번째')
    expect(value(form, '#set-nickname')).toBe('두번째')
  })

  it('저장에 실패하면 입력을 유지하고 오류를 보여준다', async () => {
    api.on(NICKNAME, () => ({ status: 409, code: 'x', message: '이미 사용 중인 닉네임입니다.' }))
    const form = render()

    await form.get('#set-nickname').setValue('중복닉')
    await form.get('form').trigger('submit')
    await flushPromises()

    expect(value(form, '#set-nickname')).toBe('중복닉')
    expect(form.get('[role=alert]').text()).toContain('이미 사용 중인 닉네임입니다.')
  })
})

describe('AccountForm', () => {
  const render = () => mount(AccountForm, { global: { plugins: [pinia] } })

  it('고치지 않은 이메일은 최신 회원 정보로 채운다', async () => {
    api.on(ME, () => ({ data: makeUser({ email: 'server@example.com' }) }))
    const form = render()

    await auth.fetchMe()
    await flushPromises()

    expect(value(form, '#set-email')).toBe('server@example.com')
  })

  it('고친 이메일은 늦게 온 회원 정보로 덮어쓰지 않는다', async () => {
    api.on(ME, () => ({ data: makeUser({ email: 'server@example.com' }) }))
    const form = render()

    await form.get('#set-email').setValue('new@example.com')
    await auth.fetchMe()
    await flushPromises()

    expect(value(form, '#set-email')).toBe('new@example.com')
  })

  it('새 이메일과 현재 비밀번호를 보내고, 성공하면 비밀번호 칸을 비운다', async () => {
    api.on('PATCH /api/v1/users/1/account', () => ({}))
    api.on(ME, () => ({ data: makeUser({ email: 'new@example.com' }) }))
    const form = render()

    await form.get('#set-email').setValue('new@example.com')
    await form.get('#set-account-pw').setValue('password1')
    await form.get('form').trigger('submit')
    await flushPromises()

    expect(api.requests[0].body).toEqual({
      email: 'new@example.com',
      currentPassword: 'password1',
    })
    expect(value(form, '#set-email')).toBe('new@example.com')
    expect(value(form, '#set-account-pw')).toBe('')
  })
})

describe('PasswordForm', () => {
  it('글자 수만 맞고 72바이트를 넘는 비밀번호가 있으므로 두 제한을 모두 안내한다', () => {
    const view = mount(PasswordForm, { global: { plugins: [pinia] } })

    expect(view.text()).toContain('8~64자')
    expect(view.text()).toContain('72바이트')
  })
})
