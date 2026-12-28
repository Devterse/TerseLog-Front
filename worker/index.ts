import type { BoardResponse, PageResponse, PostResponse, PostSummaryResponse, ResponseDto } from '../src/types/api'
import { boardMeta, escapeHtml, type PageMeta, postMeta, replaceMeta, SITE_ORIGIN } from './pageMeta'

// Cloudflare에서 실행되는 코드. wrangler.jsonc의 run_worker_first에 적은 주소만 여기를 거친다.
// 카카오톡 등은 화면의 JS를 실행하지 않으므로, 글 정보를 HTML에 미리 넣어 준다.
// API가 없거나 늦으면 정보 없이 원래 화면을 그대로 준다

export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> }
  API_BASE_URL: string
}

interface Context {
  waitUntil(promise: Promise<unknown>): void
}

// 화면을 여는 사람도 이만큼 기다릴 수 있으므로 짧게 둔다
const PAGE_API_TIMEOUT_MS = 1500
const SITEMAP_API_TIMEOUT_MS = 10_000
const SITEMAP_PAGE_SIZE = 100
// 무료 요금제는 요청 한 번에 외부 호출이 50번까지다. 글이 이보다 많아지면(약 4천 개) 사이트맵을 나눠야 한다
const SITEMAP_MAX_API_CALLS = 45
const SITEMAP_CACHE_SECONDS = 3600

class NotFoundError extends Error {}

async function callApi<T>(env: Env, path: string, timeout: number): Promise<T> {
  const response = await fetch(`${env.API_BASE_URL}/api/v1${path}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(timeout),
  })
  const body = (await response.json()) as ResponseDto<T>
  // 서버 앞단이 준 404와 구분하려고 글이 없다는 응답 코드까지 확인한다
  if (response.status === 404 && body.code === 'p003') throw new NotFoundError()
  if (!response.ok || body.data == null) throw new Error(`API 응답 ${response.status}: ${path}`)
  return body.data
}

// 이 주소에 넣을 정보. 글·게시판 화면이 아니면 null
function findMeta(url: URL, env: Env): Promise<PageMeta> | null {
  const [, kind, id] = url.pathname.match(/^\/(posts|boards)\/(\d+)\/?$/) ?? []
  if (kind === 'posts') {
    return callApi<PostResponse>(env, `/posts/${id}?countView=false`, PAGE_API_TIMEOUT_MS).then((post) =>
      postMeta(post, env.API_BASE_URL),
    )
  }
  if (kind === 'boards') {
    return callApi<BoardResponse[]>(env, '/boards', PAGE_API_TIMEOUT_MS).then((boards) => {
      const board = boards.find((b) => b.id === Number(id))
      if (!board) throw new NotFoundError()
      return boardMeta(board, Number(url.searchParams.get('page')) || 1)
    })
  }
  return null
}

async function servePage(request: Request, env: Env): Promise<Response> {
  const metaPromise = findMeta(new URL(request.url), env)
  if (!metaPromise) return env.ASSETS.fetch(request)

  const [page, meta] = await Promise.all([
    // 브라우저의 If-None-Match 등을 넘기면 본문 없는 304가 와서 정보를 넣을 수 없으므로 주소만 넘긴다
    env.ASSETS.fetch(new Request(request.url)),
    metaPromise.catch((error: unknown) => {
      if (error instanceof NotFoundError) return error
      console.warn('공유 미리보기 정보를 넣지 못함', error)
      return null
    }),
  ])
  if (!page.ok || !meta) return page

  // 없는 글은 화면은 그대로 주되 404로 알려 검색에 남지 않게 한다
  if (meta instanceof NotFoundError) return new Response(page.body, { status: 404, headers: page.headers })

  const headers = new Headers(page.headers)
  // 파일 기준 값이라 내용을 바꾼 응답에는 맞지 않는다
  headers.delete('ETag')
  headers.delete('Content-Length')
  return new Response(replaceMeta(await page.text(), meta), { headers })
}

async function buildSitemap(env: Env): Promise<string> {
  const boards = await callApi<BoardResponse[]>(env, '/boards', SITEMAP_API_TIMEOUT_MS)
  const urls: { path: string; updatedAt?: string }[] = [{ path: '/' }]
  let calls = 1

  for (const board of boards) {
    urls.push({ path: `/boards/${board.id}` })
    for (let page = 1, last = false; !last && calls < SITEMAP_MAX_API_CALLS; page++, calls++) {
      const posts = await callApi<PageResponse<PostSummaryResponse>>(
        env,
        `/boards/${board.id}/posts?page=${page}&size=${SITEMAP_PAGE_SIZE}`,
        SITEMAP_API_TIMEOUT_MS,
      )
      for (const post of posts.content) urls.push({ path: `/posts/${post.id}`, updatedAt: post.updateAt })
      last = posts.last
    }
  }

  const entries = urls.map(({ path, updatedAt }) => {
    const lastmod = updatedAt ? `<lastmod>${escapeHtml(updatedAt)}</lastmod>` : ''
    return `<url><loc>${SITE_ORIGIN}${path}</loc>${lastmod}</url>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`
}

async function serveSitemap(env: Env, ctx: Context): Promise<Response> {
  // 만들 때마다 API를 여러 번 부르므로 한 시간 동안 다시 쓴다. 쿼리를 바꿔 우회하지 못하게 주소를 고정한다
  const cache = (caches as CacheStorage & { default: Cache }).default
  const cacheKey = `${SITE_ORIGIN}/sitemap.xml`
  const cached = await cache.match(cacheKey)
  if (cached) return cached

  try {
    const response = new Response(await buildSitemap(env), {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': `public, max-age=${SITEMAP_CACHE_SECONDS}`,
      },
    })
    ctx.waitUntil(cache.put(cacheKey, response.clone()))
    return response
  } catch (error) {
    console.warn('사이트맵을 만들지 못함', error)
    // 일부만 담긴 목록 대신 나중에 다시 오라고 알린다
    return new Response('sitemap unavailable', { status: 503, headers: { 'Retry-After': '3600' } })
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: Context): Promise<Response> {
    if (request.method !== 'GET' && request.method !== 'HEAD') return env.ASSETS.fetch(request)
    if (new URL(request.url).pathname === '/sitemap.xml') return serveSitemap(env, ctx)
    return servePage(request, env)
  },
}
