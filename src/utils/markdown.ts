import MarkdownIt from 'markdown-it'
import DOMPurify from 'dompurify'
import { API_BASE_URL } from '@/utils/env'
import { highlight, languageLabel } from '@/utils/highlight'

const md = new MarkdownIt({
  html: false, // 원시 HTML 비활성화 (서버 명세: markdown-it html: false -> DOMPurify -> v-html)
  linkify: true,
  breaks: true,
  typographer: false,
})

// 외부 링크는 새 탭으로 열리도록 안전하게 속성 보강
const defaultLinkOpen =
  md.renderer.rules.link_open ||
  function (tokens, idx, options, _env, self) {
    return self.renderToken(tokens, idx, options)
  }

md.renderer.rules.link_open = function (tokens, idx, options, env, self) {
  const token = tokens[idx]
  const href = token.attrGet('href')
  if (href && /^https?:\/\//i.test(href)) {
    token.attrSet('target', '_blank')
    token.attrSet('rel', 'noopener noreferrer')
  }
  return defaultLinkOpen(tokens, idx, options, env, self)
}

// 좁은 화면에서 넓은 표가 페이지 전체를 밀지 않게, 표만 가로로 스크롤되는 영역으로 감싼다
md.renderer.rules.table_open = () => '<div class="table-scroll thin-scroll"><table>\n'
md.renderer.rules.table_close = () => '</table></div>\n'

// 코드 블록: 위에 언어 이름과 복사 버튼을 붙이고 색을 입힌다. 복사 버튼의 동작은 MarkdownBody가 맡는다
md.renderer.rules.fence = (tokens, idx) => {
  const { content, info } = tokens[idx]
  const lang = info.trim().split(/\s+/)[0]
  const code = highlight(content, lang) ?? md.utils.escapeHtml(content)
  return `<div class="code-block"><div class="code-head"><span>${md.utils.escapeHtml(languageLabel(lang))}</span><button type="button" class="code-copy">복사</button></div><pre class="thin-scroll"><code>${code}</code></pre></div>\n`
}

// 목차에서 찾아갈 수 있게 제목마다 순서대로 id를 붙인다. tabindex는 목차로 이동한 뒤 키보드가 그 자리부터 이어지게 한다
md.core.ruler.push('heading_id', (state) => {
  state.tokens
    .filter((token) => token.type === 'heading_open')
    .forEach((token, index) => {
      token.attrSet('id', `section-${index + 1}`)
      token.attrSet('tabindex', '-1')
    })
})

export interface Heading {
  id: string
  text: string
  level: number
}

const TOC_MAX_LEVEL = 3

// 목차에 넣을 제목(h1~h3). 인용문·목록 안의 제목과 글자가 없는 제목은 뺀다
export function extractHeadings(source: string): Heading[] {
  const tokens = md.parse(source, {})
  return tokens.flatMap((token, index) => {
    const level = Number(token.tag.slice(1))
    if (token.type !== 'heading_open' || token.level > 0 || level > TOC_MAX_LEVEL) return []
    const parts = tokens[index + 1].children ?? []
    const text = parts.map((part) => (part.type === 'image' ? '' : part.content)).join('').trim()
    return text ? [{ id: String(token.attrGet('id')), text, level }] : []
  })
}

export function resolveImageUrl(url: string): string {
  if (!url) return ''
  if (/^https?:\/\//i.test(url)) return url
  if (!API_BASE_URL) return url
  return url.startsWith('/') ? `${API_BASE_URL}${url}` : `${API_BASE_URL}/${url}`
}

// 우리 서버에 올린 이미지면 저장 이름, 외부 이미지면 null
export function ownImageName(url: string): string | null {
  const prefix = `${API_BASE_URL}/images/`
  const resolved = resolveImageUrl(url)
  return resolved.startsWith(prefix) ? extractImageFilename(resolved) : null
}

export function extractImageFilename(url: string): string | null {
  const match = url.match(/\/([0-9a-f-]+\.(?:jpg|jpeg|png))(?:\?.*)?$/i)
  return match ? match[1] : null
}

// privateImages: 저장 이름 → 토큰을 붙여 받은 이미지의 blob 주소(usePrivateImages)
export function renderSafeMarkdown(source: string, privateImages?: ReadonlyMap<string, string>): string {
  if (!source) return ''
  const rawHtml = md.render(source)
  const sanitized = DOMPurify.sanitize(rawHtml, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['target', 'rel'],
  })

  // 상대 경로(/images/...)는 API 주소를 붙이고, 따로 받아 둔 이미지는 그 주소로 바꾼다
  return sanitized.replace(/(<img [^>]*?src=")([^"]+)"/g, (whole, before: string, url: string) => {
    const name = ownImageName(url)
    return name ? `${before}${privateImages?.get(name) ?? resolveImageUrl(url)}"` : whole
  })
}
