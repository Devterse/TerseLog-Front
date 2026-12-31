import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import worker, { type Env } from './index'

const API = 'https://api.example.com'
const indexHtml = readFileSync('index.html', 'utf8')
const board = { id: 1, name: '개발', description: '개발 이야기', writePermission: 'USER', icon: 'FOLDER' }
const post = {
  id: 7,
  title: '첫 글',
  content: '# 안녕\n\n반갑습니다 **여러분**\n\n![그림](/images/a.png)',
  viewCnt: 0,
  commentCnt: 0,
  board,
  user: { id: 3, nickname: '성욱' },
  createAt: '2026-12-14T10:00:00Z',
  updateAt: '2026-12-15T10:00:00Z',
}

const ok = (data: unknown) => Response.json({ code: '0000', data })

// 등록한 경로에만 답하는 가짜 API. 부른 경로를 돌려준다
function stubApi(replies: Record<string, () => Response | Promise<Response>>) {
  const calls: string[] = []
  vi.stubGlobal('fetch', async (url: string) => {
    const path = url.replace(`${API}/api/v1`, '')
    calls.push(path)
    const reply = replies[path]
    if (!reply) throw new TypeError('연결 실패')
    return reply()
  })
  return calls
}

const env: Env = {
  API_BASE_URL: API,
  ASSETS: {
    // 조건부 요청에는 Cloudflare처럼 본문 없는 304를 준다
    fetch: async (request) =>
      request.headers.has('If-None-Match')
        ? new Response(null, { status: 304 })
        : new Response(indexHtml, { headers: { 'Content-Security-Policy': "default-src 'self'", ETag: '"file"' } }),
  },
}

async function open(path: string, init?: RequestInit) {
  const pending: Promise<unknown>[] = []
  const response = await worker.fetch(new Request(`https://terselog.com${path}`, init), env, {
    waitUntil: (promise) => pending.push(promise),
  })
  await Promise.all(pending)
  return response
}

async function openPage(path: string) {
  const html = await (await open(path)).text()
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const meta = (key: string) =>
    doc.querySelector(`meta[property="${key}"], meta[name="${key}"]`)?.getAttribute('content')
  return { html, doc, meta }
}

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('글 주소', () => {
  it('글의 제목·설명·첫 이미지를 HTML에 넣는다', async () => {
    stubApi({ '/posts/7?countView=false': () => ok(post) })

    const { doc, meta } = await openPage('/posts/7')

    expect(doc.title).toBe('첫 글 — TerseLog')
    expect(meta('og:title')).toBe('첫 글')
    expect(meta('og:description')).toBe('안녕 반갑습니다 여러분')
    expect(meta('og:image')).toBe(`${API}/images/a.png`)
    expect(meta('og:type')).toBe('article')
    expect(doc.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe('https://terselog.com/posts/7')
    expect(doc.querySelectorAll('title, meta[property="og:title"]')).toHaveLength(2)
    expect(doc.querySelector('#app')).not.toBeNull()
  })

  it('이미지가 없거나 쓸 수 없는 주소면 기본 이미지를 넣는다', async () => {
    stubApi({ '/posts/7?countView=false': () => ok({ ...post, content: '![x](data:image/png;base64,AA) 글' }) })

    const { meta } = await openPage('/posts/7')

    expect(meta('og:image')).toBe('https://terselog.com/og-default.png')
  })

  it('제목과 본문에 든 HTML은 태그가 되지 않고 글자로 남는다', async () => {
    const attack = `"><script>alert(1)</script> $& </title>`
    stubApi({ '/posts/7?countView=false': () => ok({ ...post, title: attack, content: attack }) })

    const { doc, meta } = await openPage('/posts/7')

    expect(doc.querySelectorAll('script')).toHaveLength(
      new DOMParser().parseFromString(indexHtml, 'text/html').querySelectorAll('script').length,
    )
    expect(meta('og:title')).toBe(attack)
    expect(meta('og:description')).toBe(attack)
    expect(doc.title).toBe(`${attack} — TerseLog`)
  })

  it('긴 본문은 이모지를 반으로 자르지 않고 줄인다', async () => {
    stubApi({ '/posts/7?countView=false': () => ok({ ...post, content: '😀'.repeat(200) }) })

    const { meta } = await openPage('/posts/7')

    expect(meta('og:description')).toBe(`${'😀'.repeat(149)}…`)
  })

  it('보안 헤더는 남기고, 내용이 바뀌었으므로 파일의 ETag는 지운다', async () => {
    stubApi({ '/posts/7?countView=false': () => ok(post) })

    const response = await open('/posts/7', { headers: { 'If-None-Match': '"file"' } })

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Security-Policy')).toBe("default-src 'self'")
    expect(response.headers.has('ETag')).toBe(false)
  })

  it('없는 글이면 화면은 그대로 주고 404로 알린다', async () => {
    stubApi({ '/posts/7?countView=false': () => Response.json({ code: 'p003', data: null }, { status: 404 }) })

    const response = await open('/posts/7')

    expect(response.status).toBe(404)
    expect(await response.text()).toBe(indexHtml)
  })

  it.each<[string, () => Response | Promise<Response>]>([
    ['연결 실패', () => Promise.reject(new TypeError('연결 실패'))],
    ['서버 오류', () => Response.json({ code: '2000', data: null }, { status: 500 })],
    ['JSON이 아닌 404', () => new Response('<h1>not found</h1>', { status: 404 })],
    ['예상과 다른 모양', () => ok({ id: 7 })],
  ])('API가 %s이면 원래 화면을 그대로 준다', async (_name, reply) => {
    stubApi({ '/posts/7?countView=false': reply })

    const response = await open('/posts/7')

    expect(response.status).toBe(200)
    expect(await response.text()).toBe(indexHtml)
  })

  it('글 수정 화면은 API를 부르지 않고 원래 화면을 준다', async () => {
    const calls = stubApi({})

    expect(await (await open('/posts/7/edit')).text()).toBe(indexHtml)
    expect(calls).toEqual([])
  })
})

describe('게시판 주소', () => {
  it('게시판 이름과 설명을 넣고, 검색·정렬은 대표 주소에서 뺀다', async () => {
    stubApi({ '/boards': () => ok([board]) })

    const { doc, meta } = await openPage('/boards/1?page=2&sortType=HITS')

    expect(doc.title).toBe('개발 — TerseLog')
    expect(meta('og:description')).toBe('개발 이야기')
    expect(meta('og:url')).toBe('https://terselog.com/boards/1?page=2')
  })

  it('없는 게시판이면 404로 알린다', async () => {
    stubApi({ '/boards': () => ok([board]) })

    expect((await open('/boards/99')).status).toBe(404)
  })
})

describe('사이트맵', () => {
  let stored: Map<string, Response>

  beforeEach(() => {
    stored = new Map()
    vi.stubGlobal('caches', {
      default: {
        match: async (key: string) => stored.get(key)?.clone(),
        put: async (key: string, response: Response) => void stored.set(key, response),
      },
    })
  })
  afterEach(() => stored.clear())

  it('모든 게시판과 모든 페이지의 글 주소를 담고, 다음 요청에는 저장한 것을 쓴다', async () => {
    const calls = stubApi({
      '/boards': () => ok([board, { ...board, id: 2 }]),
      '/boards/1/posts?page=1&size=100': () => ok({ content: [post], last: false }),
      '/boards/1/posts?page=2&size=100': () => ok({ content: [{ ...post, id: 8 }], last: true }),
      '/boards/2/posts?page=1&size=100': () => ok({ content: [], last: true }),
    })

    const xml = await (await open('/sitemap.xml')).text()
    const again = await (await open('/sitemap.xml?x=1')).text()

    const locations = [...xml.matchAll(/<loc>https:\/\/terselog\.com([^<]*)<\/loc>/g)].map(([, path]) => path)
    expect(locations).toEqual(['/', '/boards/1', '/posts/7', '/posts/8', '/boards/2'])
    expect(xml).toContain('<lastmod>2026-12-15T10:00:00Z</lastmod>')
    expect(again).toBe(xml)
    expect(calls).toHaveLength(4)
  })

  it('API를 못 부르면 503으로 답하고 저장하지 않는다', async () => {
    stubApi({ '/boards': () => ok([board]) })

    expect((await open('/sitemap.xml')).status).toBe(503)
    expect(stored.size).toBe(0)
  })
})
