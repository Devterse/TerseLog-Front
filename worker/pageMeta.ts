import MarkdownIt from 'markdown-it'
import type { BoardResponse, PostResponse } from '../src/types/api'

export const SITE_ORIGIN = 'https://terselog.com'
const SITE_NAME = 'TerseLog'
const DEFAULT_IMAGE = `${SITE_ORIGIN}/og-default.png`
const DESCRIPTION_MAX_LENGTH = 150

export interface PageMeta {
  title: string
  description: string
  url: string
  image: string
  article?: { publishedAt: string; modifiedAt: string; author: string }
}

// 화면(src/utils/markdown.ts)과 같은 기준으로 읽는다: 원시 HTML은 태그가 아니라 글자다
const md = new MarkdownIt({ html: false })

// 본문에서 보이는 글자만 이어 붙인 설명과 첫 이미지. 코드 블록은 설명에 넣지 않는다
function readBody(content: string, apiBaseUrl: string) {
  const texts: string[] = []
  let image: string | null = null
  for (const block of md.parse(content, {})) {
    if (block.type !== 'inline') continue
    let text = ''
    for (const token of block.children ?? []) {
      if (token.type === 'text' || token.type === 'code_inline') text += token.content
      else if (token.type === 'softbreak' || token.type === 'hardbreak') text += ' '
      else if (token.type === 'image') image ??= toImageUrl(token.attrGet('src') ?? '', apiBaseUrl)
    }
    texts.push(text)
  }
  return { description: truncate(texts.join(' ').replace(/\s+/g, ' ').trim()), image }
}

function toImageUrl(src: string, apiBaseUrl: string): string | null {
  if (/^https?:\/\//i.test(src)) return src
  return src.startsWith('/images/') ? apiBaseUrl + src : null
}

function truncate(text: string): string {
  const chars = [...text]
  return chars.length <= DESCRIPTION_MAX_LENGTH ? text : `${chars.slice(0, DESCRIPTION_MAX_LENGTH - 1).join('')}…`
}

export function postMeta(post: PostResponse, apiBaseUrl: string): PageMeta {
  const { description, image } = readBody(post.content, apiBaseUrl)
  return {
    title: post.title,
    description: description || `${post.user.nickname}님이 ${SITE_NAME}에 쓴 글`,
    url: `${SITE_ORIGIN}/posts/${post.id}`,
    image: image ?? DEFAULT_IMAGE,
    article: { publishedAt: post.createAt, modifiedAt: post.updateAt, author: post.user.nickname },
  }
}

export function boardMeta(board: BoardResponse, page: number): PageMeta {
  return {
    title: board.name,
    description: truncate(board.description) || `${SITE_NAME} ${board.name} 게시판`,
    // 검색어·정렬만 다른 주소는 같은 페이지로 알린다
    url: `${SITE_ORIGIN}/boards/${board.id}${page > 1 ? `?page=${page}` : ''}`,
    image: DEFAULT_IMAGE,
  }
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function renderMeta(meta: PageMeta): string {
  const tag = (attribute: 'name' | 'property', key: string, value: string) =>
    `<meta ${attribute}="${key}" content="${escapeHtml(value)}" />`
  const tags = [
    `<title>${escapeHtml(meta.title)} — ${SITE_NAME}</title>`,
    `<link rel="canonical" href="${escapeHtml(meta.url)}" />`,
    tag('name', 'description', meta.description),
    tag('property', 'og:site_name', SITE_NAME),
    tag('property', 'og:locale', 'ko_KR'),
    tag('property', 'og:type', meta.article ? 'article' : 'website'),
    tag('property', 'og:title', meta.title),
    tag('property', 'og:description', meta.description),
    tag('property', 'og:url', meta.url),
    tag('property', 'og:image', meta.image),
    tag('name', 'twitter:card', 'summary_large_image'),
  ]
  if (meta.article) {
    tags.push(
      tag('name', 'author', meta.article.author),
      tag('property', 'article:published_time', meta.article.publishedAt),
      tag('property', 'article:modified_time', meta.article.modifiedAt),
    )
  }
  return tags.join('\n    ')
}

// index.html의 기본 정보를 이 페이지의 정보로 바꾼다. 표시가 없으면 그대로 둔다
export function replaceMeta(html: string, meta: PageMeta): string {
  // 글 제목의 $&가 치환 문법으로 해석되지 않게 함수로 넘긴다
  return html.replace(/(<!-- page-meta:start -->)[\s\S]*?(<!-- page-meta:end -->)/, (_all, start, end) =>
    [start, renderMeta(meta), end].join('\n    '),
  )
}
