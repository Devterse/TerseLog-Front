import hljs from 'highlight.js/lib/core'
import bash from 'highlight.js/lib/languages/bash'
import c from 'highlight.js/lib/languages/c'
import cpp from 'highlight.js/lib/languages/cpp'
import csharp from 'highlight.js/lib/languages/csharp'
import css from 'highlight.js/lib/languages/css'
import diff from 'highlight.js/lib/languages/diff'
import dockerfile from 'highlight.js/lib/languages/dockerfile'
import go from 'highlight.js/lib/languages/go'
import ini from 'highlight.js/lib/languages/ini'
import java from 'highlight.js/lib/languages/java'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import kotlin from 'highlight.js/lib/languages/kotlin'
import properties from 'highlight.js/lib/languages/properties'
import python from 'highlight.js/lib/languages/python'
import rust from 'highlight.js/lib/languages/rust'
import sql from 'highlight.js/lib/languages/sql'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'
import yaml from 'highlight.js/lib/languages/yaml'

// 자주 쓰는 언어만 담는다(전부 담으면 화면 파일이 커진다). 별칭(ts, js, py, sh, html 등)은 라이브러리가 함께 등록한다
const LANGUAGES = {
  bash, c, cpp, csharp, css, diff, dockerfile, go, ini, java, javascript, json, kotlin, properties, python, rust, sql,
  typescript, xml, yaml,
}
for (const [name, language] of Object.entries(LANGUAGES)) hljs.registerLanguage(name, language)
hljs.registerAliases('vue', { languageName: 'xml' })
hljs.registerAliases(['shell', 'console'], { languageName: 'bash' })

// 라이브러리의 이름이 어색한 것만 바꾼다
const LABELS: Record<string, string> = { Bash: '터미널', 'HTML, XML': 'HTML', 'TOML, also INI': 'TOML', '.properties': 'Properties' }

// ``` 뒤에 적은 언어를 화면에 보일 이름으로 바꾼다. 모르는 언어는 적은 그대로 보인다
export function languageLabel(lang: string): string {
  if (!lang) return '코드'
  if (lang.toLowerCase() === 'vue') return 'Vue'
  const name = hljs.getLanguage(lang)?.name ?? lang
  return LABELS[name] ?? name
}

// 색을 입힌 HTML(코드의 특수문자는 이스케이프됨). 언어를 적지 않았거나 모르는 언어면 null
export function highlight(code: string, lang: string): string | null {
  if (!hljs.getLanguage(lang)) return null
  return hljs.highlight(code, { language: lang, ignoreIllegals: true }).value
}
