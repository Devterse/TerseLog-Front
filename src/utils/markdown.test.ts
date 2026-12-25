import DOMPurify from 'dompurify'
import { describe, expect, it, vi } from 'vitest'
import { renderSafeMarkdown } from '@/utils/markdown'

// 문자열 비교 대신 실제로 만들어지는 요소를 본다(본문에 글자로 남은 "onerror"는 위험하지 않다)
function render(source: string, renderer = renderSafeMarkdown): HTMLElement {
  const root = document.createElement('div')
  root.innerHTML = renderer(source)
  return root
}

describe('위험한 입력 무력화', () => {
  it.each([
    '<img src=x onerror=alert(1)>',
    '<script>alert(1)</script>',
    '<svg onload=alert(1)></svg>',
    '<iframe src="javascript:alert(1)"></iframe>',
  ])('원시 HTML은 요소가 아니라 글자로 보여준다: %s', (html) => {
    const root = render(html)

    expect(root.querySelector('img, script, svg, iframe')).toBeNull()
    expect(root.textContent?.trim()).toBe(html)
  })

  it.each([
    '[클릭](javascript:alert(1))',
    '[클릭](JaVaScRiPt:alert(1))',
    '[클릭](&#106;avascript:alert(1))',
    '[클릭](vbscript:alert(1))',
    '[클릭](data:text/html;base64,PHNjcmlwdD4=)',
    '<javascript:alert(1)>',
  ])('위험한 주소는 링크로 만들지 않는다: %s', (source) => {
    expect(render(source).querySelector('a[href]')).toBeNull()
  })

  it('이미지 주소의 javascript:를 막는다', () => {
    expect(render('![그림](javascript:alert(1))').querySelector('img[src]')).toBeNull()
  })

  it('이미지 설명·제목으로 속성을 끼워 넣을 수 없다', () => {
    const img = render('![x" onerror="alert(1)](/images/a.png "t\\" onload=\\"alert(1)")').querySelector('img')

    expect(img?.getAttributeNames().sort()).toEqual(['alt', 'src', 'title'])
  })

  // markdown-it 설정이 잘못 바뀌어도 막아 주는 두 번째 방어선이 빠지지 않게 한다
  it('markdown-it의 결과를 DOMPurify로 거른 값을 돌려준다', () => {
    vi.spyOn(DOMPurify, 'sanitize').mockReturnValue('걸러진 결과')

    expect(renderSafeMarkdown('본문')).toBe('걸러진 결과')
  })
})

describe('정상 마크다운', () => {
  it('넓은 표가 페이지를 밀지 않게 가로 스크롤 영역으로 감싼다', () => {
    const root = render('| 가 | 나 |\n|---|---|\n| 1 | 2 |\n\n다음 문단')

    expect(root.querySelector('.table-scroll > table td')?.textContent).toBe('1')
    expect(root.querySelector('.table-scroll')?.textContent).not.toContain('다음 문단')
  })

  it('제목·강조·목록·코드를 그린다', () => {
    const root = render('# 제목\n\n**굵게**\n\n- 항목\n\n```\n<b>코드</b>\n```')

    expect(root.querySelector('h1')?.textContent).toBe('제목')
    expect(root.querySelector('strong')?.textContent).toBe('굵게')
    expect(root.querySelector('li')?.textContent).toBe('항목')
    expect(root.querySelector('pre code')?.textContent).toBe('<b>코드</b>\n')
  })

  it('외부 링크는 새 탭으로 열고 opener를 넘기지 않는다', () => {
    const link = render('[외부](https://example.com)').querySelector('a')

    expect(link?.getAttribute('target')).toBe('_blank')
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('내부 링크는 같은 탭에서 연다', () => {
    const link = render('[내부](/posts/1)').querySelector('a')

    expect(link?.getAttribute('href')).toBe('/posts/1')
    expect(link?.hasAttribute('target')).toBe(false)
  })

  it('업로드한 /images/ 이미지의 주소를 유지한다', () => {
    expect(render('![이미지](/images/a.png)').querySelector('img')?.getAttribute('src')).toBe('/images/a.png')
  })

  it('API 주소가 따로 있으면 /images/ 앞에만 붙인다', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.com/')
    vi.resetModules()
    const { renderSafeMarkdown: renderWithBase } = await import('@/utils/markdown')

    const srcs = [...render('![a](/images/a.png) ![b](https://other.com/b.png)', renderWithBase).querySelectorAll('img')]
      .map((img) => img.getAttribute('src'))

    expect(srcs).toEqual(['https://api.example.com/images/a.png', 'https://other.com/b.png'])
  })
})
