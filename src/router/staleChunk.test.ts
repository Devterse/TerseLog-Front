import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { recoverFromStaleChunk } from '@/router/staleChunk'

const openPage = vi.fn()
const onOffline = vi.fn()
let router: Router

// Vite가 화면 파일을 불러오지 못했을 때처럼 이벤트를 보낸 뒤 같은 오류로 실패한다
function missingChunk(): Promise<never> {
  const error = new TypeError('Failed to fetch dynamically imported module')
  window.dispatchEvent(Object.assign(new Event('vite:preloadError'), { payload: error }))
  return Promise.reject(error)
}

beforeEach(() => {
  openPage.mockReset()
  onOffline.mockReset()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { render: () => null } },
      { path: '/login', component: missingChunk },
      { path: '/broken', component: () => Promise.reject(new Error('다른 오류')) },
    ],
  })
  recoverFromStaleChunk(router, { openPage, onOffline })
})

afterEach(() => vi.restoreAllMocks())

it('화면 파일이 없으면 옮기려던 주소를 새로 연다', async () => {
  await router.push('/')
  await router.push('/login?redirect=/settings').catch(() => {})

  expect(openPage).toHaveBeenCalledExactlyOnceWith('/login?redirect=/settings')
})

it('처음 연 화면에서 실패하면 다시 열지 않는다(무한 새로고침 방지)', async () => {
  await router.push('/login').catch(() => {})

  expect(openPage).not.toHaveBeenCalled()
})

it('인터넷이 끊겼으면 보던 화면을 유지하고 알린다', async () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
  await router.push('/')
  await router.push('/login').catch(() => {})

  expect(openPage).not.toHaveBeenCalled()
  expect(onOffline).toHaveBeenCalledOnce()
})

it('화면 파일과 관계없는 오류에는 새로 열지 않는다', async () => {
  await router.push('/')
  await router.push('/broken').catch(() => {})

  expect(openPage).not.toHaveBeenCalled()
})
