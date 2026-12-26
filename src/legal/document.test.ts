import { describe, expect, it } from 'vitest'
import { isDraft, legalMarkdown } from '@/legal/document'

const filled = { name: '홍길동', email: 'help@example.com', effectiveDate: '2027년 1월 26일' }

describe('이용약관과 개인정보 처리방침', () => {
  it.each(['privacy', 'terms'] as const)('%s에 운영자 정보와 시행일이 모두 들어간다', (doc) => {
    const text = legalMarkdown(doc, filled)

    for (const value of Object.values(filled)) expect(text).toContain(value)
    expect(text).not.toContain('{{')
  })

  it('운영자 정보가 하나라도 비어 있으면 초안이다', () => {
    expect(isDraft(filled)).toBe(false)
    expect(isDraft({ ...filled, email: '' })).toBe(true)
  })
})
