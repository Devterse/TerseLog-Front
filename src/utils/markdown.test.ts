import DOMPurify from 'dompurify'
import { describe, expect, it, vi } from 'vitest'
import { extractHeadings, renderSafeMarkdown } from '@/utils/markdown'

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

describe('코드 블록', () => {
  const block = (source: string) => render(source).querySelector('.code-block')

  it('언어를 적으면 색을 입히고 언어 이름을 보여준다', () => {
    const root = block('```ts\nconst a = 1\n```')

    expect(root?.querySelector('.code-head span')?.textContent).toBe('TypeScript')
    expect(root?.querySelector('.hljs-keyword')?.textContent).toBe('const')
    expect(root?.querySelector('code')?.textContent).toBe('const a = 1\n')
  })

  it.each([
    ['sh', '터미널'],
    ['console', '터미널'],
    ['html', 'HTML'],
    ['vue', 'Vue'],
    ['', '코드'],
    ['elixir', 'elixir'],
  ])('``` 뒤의 "%s"는 "%s"로 보여준다', (lang, label) => {
    expect(block('```' + lang + '\nx\n```')?.querySelector('.code-head span')?.textContent).toBe(label)
  })

  it.each(['', 'html', '모르는언어', '"><img/src=x/onerror=alert(1)>'])(
    '코드와 언어 이름에 든 HTML은 글자로만 보여준다: %s',
    (lang) => {
      const code = '<img src=x onerror=alert(1)><script>alert(1)</script>'
      const root = render('```' + lang + '\n' + code + '\n```')

      expect(root.querySelector('img, script')).toBeNull()
      expect(root.querySelector('code')?.textContent).toBe(code + '\n')
    },
  )
})

describe('목차', () => {
  it('제목(h1~h3)을 순서대로 뽑고, 화면의 제목과 같은 id를 준다', () => {
    const source = '# 하나\n\n## `코드`와 **굵은** 제목\n\n#### 너무 작은 제목\n\n### 하나'
    const root = render(source)

    const headings = extractHeadings(source)

    expect(headings.map(({ text, level }) => [text, level])).toEqual([['하나', 1], ['코드와 굵은 제목', 2], ['하나', 3]])
    expect(headings.map(({ id }) => root.querySelector(`#${id}`)?.textContent)).toEqual(['하나', '코드와 굵은 제목', '하나'])
  })

  it('코드 안의 #과 인용문 안의 제목은 넣지 않는다', () => {
    expect(extractHeadings('```\n# 주석\n```\n\n> ## 인용\n\n## 진짜').map((h) => h.text)).toEqual(['진짜'])
  })
})
