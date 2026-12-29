// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { basename } from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { parse } from 'vue/compiler-sfc'

// 타입 체크와 동작 테스트가 보지 못하는 것(길이, 반복, 의존 방향, 안 쓰는 코드, 낡은 문서)을 소스에서 검사한다.
// 기준은 CLAUDE.md "자동 소스 검사". 걸리면 숫자를 늘리지 말고 코드를 고친다.
const MAX_FUNCTION_LINES = 30
const MAX_COMMENT_LINES = 8
const DUPLICATE_LINES = 6

// 괄호뿐인 줄, import, 닫는 태그, 이름만 늘어놓은 줄(구조 분해·반환 목록)
const IGNORED_IN_DUPLICATES = /^(.{1,2}|import .*|<\/\w+>|\w+,)$/

const files = ['src', 'worker']
  .flatMap((root) => readdirSync(root, { recursive: true, encoding: 'utf8' }).map((path) => `${root}/${path}`))
  .filter((path) => /\.(ts|vue)$/.test(path))
const sources = files
  .filter((path) => !path.endsWith('.test.ts') && !path.startsWith('src/test/') && !path.endsWith('.d.ts'))
  .map((path) => ({ path, text: readFileSync(path, 'utf8') }))

/** 상태와 함수를 묶는 함수(useXxx, 스토어)는 길이를 재지 않고 안에 있는 함수를 잰다 */
function isContainer(node: ts.Node) {
  if (ts.isFunctionDeclaration(node)) return /^use[A-Z]/.test(node.name?.text ?? '')
  return ts.isCallExpression(node.parent) && node.parent.expression.getText() === 'defineStore'
}

const isComment = (line: string) => /^\s*(\/\/|\/\*|\*|<!--)/.test(line)
const isCode = (line: string) => line.trim() !== '' && !isComment(line)

/** .vue는 script만 남기고 나머지를 빈 줄로 바꿔 줄 번호를 유지한다 */
function scriptOf({ path, text }: { path: string; text: string }) {
  if (!path.endsWith('.vue')) return text
  const { descriptor } = parse(text)
  const script = descriptor.scriptSetup ?? descriptor.script
  return script ? '\n'.repeat(script.loc.start.line - 1) + script.content : ''
}

describe('소스 규칙', () => {
  it('함수의 코드는 30줄을 넘지 않는다(빈 줄·주석과 안에 있는 다른 함수 제외, useXxx·스토어는 안의 함수만)', () => {
    const violations: string[] = []
    for (const source of sources) {
      const file = ts.createSourceFile('source.ts', scriptOf(source), ts.ScriptTarget.Latest, true)
      const lines = file.text.split('\n')
      const lineOf = (position: number) => file.getLineAndCharacterOfPosition(position).line

      // 함수마다 자기 줄을 모은다. 안쪽 함수의 본문 줄은 안쪽 함수의 것이다
      const visit = (node: ts.Node, outer: Set<number> | null) => {
        let own = outer
        const body = ts.isFunctionLike(node) && 'body' in node ? (node.body as ts.Node | undefined) : undefined
        if (body && ts.isBlock(body)) {
          own = new Set()
          for (let i = lineOf(body.getStart()) + 1; i < lineOf(body.end); i++) {
            own.add(i)
            outer?.delete(i)
          }
        }
        ts.forEachChild(node, (child) => visit(child, own))
        if (own && own !== outer && !isContainer(node)) {
          const count = [...own].filter((i) => isCode(lines[i])).length
          if (count > MAX_FUNCTION_LINES) violations.push(`${source.path}:${lineOf(node.getStart()) + 1} ${count}줄`)
        }
      }
      visit(file, null)
    }
    expect(violations).toEqual([])
  })

  it('이어진 주석은 8줄을 넘지 않는다', () => {
    const violations = sources.flatMap(({ path, text }) => {
      let length = 0
      return [...text.split('\n'), ''].flatMap((line, i) => {
        if (isComment(line)) {
          length++
          return []
        }
        const found = length > MAX_COMMENT_LINES ? [`${path}:${i - length + 1} ${length}줄`] : []
        length = 0
        return found
      })
    })
    expect(violations).toEqual([])
  })

  it('같은 코드나 화면 태그가 6줄 이상 두 곳에 반복되지 않는다', () => {
    const seen = new Map<string, string>()
    const violations: string[] = []
    for (const { path, text } of sources) {
      if (path.startsWith('src/types/')) continue // 백엔드 DTO를 그대로 옮긴 것이라 겹쳐도 둔다
      const lines = text.split('\n')
        // 맨 앞의 <template>은 파일마다 다르게 봐서 script와 화면 태그를 이어서 비교하지 않는다
        .map((line, i) => ({ text: line === '<template>' ? path : line.trim(), at: `${path}:${i + 1}` }))
        .filter((line) => isCode(line.text) && !IGNORED_IN_DUPLICATES.test(line.text))
      for (let i = 0; i + DUPLICATE_LINES <= lines.length; i++) {
        const block = lines.slice(i, i + DUPLICATE_LINES).map((line) => line.text).join('\n')
        const before = seen.get(block)
        if (before) violations.push(`${before} = ${lines[i].at}`)
        else seen.set(block, lines[i].at)
      }
    }
    expect(violations).toEqual([])
  })

  it('의존 방향을 지킨다(CLAUDE.md "구조")', () => {
    const forbidden: [from: RegExp, to: RegExp][] = [
      [/^src\/utils\//, /@\/(api|stores|composables|components|views|router)\b/],
      [/^src\/api\//, /@\/(stores|composables|components|views|router)\b/],
      [/^src\/stores\//, /@\/(composables|components|views)\b/],
      [/^src\/composables\//, /@\/(components|views)\b/],
      [/^src\/components\//, /@\/views\b/],
      [/^src\/(?!api\/client\.ts|utils\/error\.ts)/, /^axios$/],
    ]
    const violations = sources.flatMap(({ path, text }) =>
      [...text.matchAll(/(?:from|import\()\s*'([^']+)'/g)].map(([, to]) => to)
        .filter((to) => forbidden.some(([from, target]) => from.test(path) && target.test(to)))
        .map((to) => `${path} -> ${to}`),
    )
    expect(violations).toEqual([])
  })

  it('다른 파일에서 쓰지 않는 export가 없다', () => {
    const texts = files.map((path) => ({ path, text: readFileSync(path, 'utf8') }))
    const violations = sources.filter(({ path }) => !path.startsWith('src/types/')).flatMap(({ path, text }) =>
      [...text.matchAll(/^export (?:async )?(?:function|const|class|interface|type) (\w+)/gm)].map(([, name]) => name)
        .filter((name) => !texts.some((other) => other.path !== path && new RegExp(`\\b${name}\\b`).test(other.text)))
        .map((name) => `${path} ${name}`),
    )
    expect(violations).toEqual([])
  })

  it('주석과 문서가 가리키는 파일과 함수가 실제로 있다', () => {
    const code = files.map((path) => readFileSync(path, 'utf8').split('\n').filter(isCode).join('\n')).join('\n')
    const names = new Set([...files, ...readdirSync('.')].map((path) => basename(path)))
    const docs = ['CLAUDE.md', 'README.md', 'docs/deploy.md'].map((path) => ({ path, text: readFileSync(path, 'utf8') }))
    const violations = [...sources, ...docs].flatMap(({ path, text }) =>
      text.split('\n').flatMap((line, i) => {
        if (!path.endsWith('.md') && !isComment(line)) return []
        const missingFiles = [...line.matchAll(/(?<![\w.*])([\w.-]+\.(?:vue|ts))\b/g)].map(([, name]) => name).filter((name) => !names.has(name))
        const missingFunctions = [...line.matchAll(/\b([a-z]\w+)\(\)/g)].map(([, name]) => name).filter((name) => !new RegExp(`\\b${name}\\b`).test(code))
        return [...missingFiles, ...missingFunctions].map((name) => `${path}:${i + 1} ${name}`)
      }),
    )
    expect(violations).toEqual([])
  })

  it('색은 토큰만 쓴다(원시 팔레트, dark: 짝, 하드코딩 hex 금지)', () => {
    const raw = /\bdark:|\b(?:bg|text|border|ring|from|to|via|fill|stroke)-(?:white|black|(?:slate|gray|zinc|neutral|red|green|blue|indigo|violet|purple|amber|yellow|emerald)-\d+)\b|\[#[0-9a-f]{3,8}\]/i
    const violations = sources.flatMap(({ path, text }) =>
      text.split('\n').flatMap((line, i) => (isCode(line) && raw.test(line) ? [`${path}:${i + 1}`] : [])),
    )
    expect(violations).toEqual([])
  })

  it('CLAUDE.md "구조" 목록이 실제 파일과 맞는다', () => {
    const structure = readFileSync('CLAUDE.md', 'utf8').split('## 구조')[1].split('\n## ')[0]
    const listed = /^src\/(components|composables|utils|stores|api)\//
    const missing = sources.filter(({ path }) => listed.test(path))
      .map(({ path }) => basename(path).replace(/\.(ts|vue)$/, ''))
      .filter((name) => !new RegExp(`\\b${name}\\b`).test(structure))
    expect(missing).toEqual([])
  })
})
