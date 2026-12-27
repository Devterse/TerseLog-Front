import { beforeEach, describe, expect, it } from 'vitest'
import { parseOAuthProvider, takeOAuthIntent } from '@/utils/oauth'
import { safeRedirect } from '@/utils/safeRedirect'

const KEY = 'terselog-oauth'

beforeEach(() => sessionStorage.clear())

describe('safeRedirect', () => {
  it('같은 사이트의 경로만 돌려준다', () => {
    expect(safeRedirect('/posts/1?x=1#c')).toBe('/posts/1?x=1#c')
    for (const bad of ['//evil.com', '/\\evil.com', 'https://evil.com', 'javascript:alert(1)', '', undefined, ['/a']]) {
      expect(safeRedirect(bad)).toBe('/')
    }
  })
})

describe('takeOAuthIntent', () => {
  it('저장한 내용을 한 번만 돌려준다', () => {
    sessionStorage.setItem(KEY, JSON.stringify({ purpose: 'withdraw', redirect: '/settings' }))

    expect(takeOAuthIntent()).toEqual({ purpose: 'withdraw', redirect: '/settings' })
    expect(takeOAuthIntent()).toEqual({ purpose: 'login', redirect: '/' })
  })

  it('깨졌거나 다른 사이트로 가는 값은 기본값으로 바꾼다', () => {
    sessionStorage.setItem(KEY, '{깨짐')
    expect(takeOAuthIntent()).toEqual({ purpose: 'login', redirect: '/' })

    sessionStorage.setItem(KEY, JSON.stringify({ purpose: '이상함', redirect: '//evil.com' }))
    expect(takeOAuthIntent()).toEqual({ purpose: 'login', redirect: '/' })
  })
})

describe('parseOAuthProvider', () => {
  it('지원하는 제공자만 알아본다', () => {
    expect(parseOAuthProvider('google')).toBe('GOOGLE')
    expect(parseOAuthProvider('github')).toBe('GITHUB')
    expect(parseOAuthProvider('naver')).toBeNull()
    expect(parseOAuthProvider('constructor')).toBeNull()
  })
})
