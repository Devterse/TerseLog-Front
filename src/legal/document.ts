import { OPERATOR } from '@/legal/operator'
import privacy from '@/legal/privacy.md?raw'
import terms from '@/legal/terms.md?raw'

const SOURCES = { privacy, terms }

export type LegalDocument = keyof typeof SOURCES

const EMPTY_VALUE = '(공개 전에 정합니다)'

export function isDraft(operator = OPERATOR): boolean {
  return Object.values(operator).some((value) => !value)
}

// 문서의 {{name}} 같은 자리를 운영자 정보로 바꾼다
export function legalMarkdown(doc: LegalDocument, operator = OPERATOR): string {
  return Object.entries(operator).reduce(
    (text, [key, value]) => text.replaceAll(`{{${key}}}`, value || EMPTY_VALUE),
    SOURCES[doc],
  )
}
