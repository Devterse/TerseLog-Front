import MarkdownIt from 'markdown-it'
import DOMPurify from 'dompurify'
import { API_BASE_URL } from '@/utils/env'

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

export function resolveImageUrl(url: string): string {
  if (!url) return ''
  if (/^https?:\/\//i.test(url)) return url
  if (!API_BASE_URL) return url
  return url.startsWith('/') ? `${API_BASE_URL}${url}` : `${API_BASE_URL}/${url}`
}

export function extractImageFilename(url: string): string | null {
  const match = url.match(/\/([0-9a-f-]+\.(?:jpg|jpeg|png))(?:\?.*)?$/i)
  return match ? match[1] : null
}

export function renderSafeMarkdown(source: string): string {
  if (!source) return ''
  const rawHtml = md.render(source)
  const sanitized = DOMPurify.sanitize(rawHtml, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['target', 'rel'],
  })

  // 서버가 상대 경로(/images/...)를 반환한 경우, API_BASE_URL이 별도로 설정돼 있으면 보정
  if (!API_BASE_URL) return sanitized
  return sanitized.replace(/src="(\/images\/[^"]+)"/g, `src="${API_BASE_URL}$1"`)
}
