import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// 배포 설정 파일끼리 어긋나면 빌드는 통과하고 배포한 뒤에야 화면이 깨진다
const headers = readFileSync('public/_headers', 'utf8')
const csp = headers.match(/Content-Security-Policy: (.+)/)?.[1] ?? ''

function directive(name: string) {
  const found = csp.split(';').map((d) => d.trim().split(/\s+/)).find(([key]) => key === name)
  return found?.slice(1) ?? []
}

describe('배포 설정', () => {
  it('보안 헤더가 운영 빌드의 API 주소로 요청하는 것을 허용한다', () => {
    const apiUrl = readFileSync('.env.production', 'utf8').match(/^VITE_API_BASE_URL=(.+)$/m)?.[1]

    expect(apiUrl).toMatch(/^https:\/\//)
    expect(directive('connect-src')).toContain(apiUrl)
  })

  it('index.html에 보안 헤더가 막는 인라인 스크립트가 없다', () => {
    const scripts = [...readFileSync('index.html', 'utf8').matchAll(/<script\b([^>]*)>/g)]

    expect(scripts.length).toBeGreaterThan(0)
    expect(directive('script-src')).toEqual(["'self'"])
    for (const [, attributes] of scripts) expect(attributes).toContain('src="/')
  })

  it('index.html이 불러오는 외부 스타일의 출처를 보안 헤더가 허용한다', () => {
    const styles = [...readFileSync('index.html', 'utf8').matchAll(/href="(https:\/\/[^"]+)"\s+rel="stylesheet"/g)]

    expect(styles.length).toBeGreaterThan(0)
    for (const [, href] of styles) expect(directive('style-src')).toContain(new URL(href).origin)
  })

  it('모든 주소를 검색에서 빼고, 로봇이 그 표시를 읽도록 robots.txt로 막지 않는다', () => {
    const allPaths = headers.match(/^\/\*\n((?: {2}.+\n?)+)/m)?.[1]
    const robots = readFileSync('public/robots.txt', 'utf8')

    expect(allPaths).toContain('X-Robots-Tag: noindex')
    expect(robots).not.toMatch(/^Disallow:[ \t]*\S/m)
    expect(robots).not.toMatch(/^Sitemap:/m)
  })

  it('공유 미리보기 코드가 화면과 같은 API 주소를 쓰고, 필요한 주소에서만 실행된다', () => {
    const apiUrl = readFileSync('.env.production', 'utf8').match(/^VITE_API_BASE_URL=(.+)$/m)?.[1]
    const wrangler = readFileSync('wrangler.jsonc', 'utf8')

    expect(wrangler.match(/"API_BASE_URL": "([^"]+)"/)?.[1]).toBe(apiUrl)
    expect(wrangler).toContain('"run_worker_first": ["/posts/*", "/boards/*", "/sitemap.xml"]')
  })

  it('빌드 결과를 올리고, 주소를 직접 열어도 화면을 주게 한다', () => {
    const wrangler = readFileSync('wrangler.jsonc', 'utf8')

    expect(wrangler).toMatch(/^\s*"directory": "\.\/dist"/m)
    expect(wrangler).toMatch(/^\s*"not_found_handling": "single-page-application"/m)
  })
})
