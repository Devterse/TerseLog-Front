import { describe, expect, it } from 'vitest'
import { splitByKeyword } from '@/utils/keyword'

const marked = (text: string, keyword: string) =>
  splitByKeyword(text, keyword)
    .map((p) => (p.match ? `[${p.text}]` : p.text))
    .join('')

describe('찾은 말로 글 나누기', () => {
  it.each([
    ['새벽 달리기 한 달째', '달리기', '새벽 [달리기] 한 달째'],
    ['Vue와 vue', 'VUE', '[Vue]와 [vue]'],
    ['c++ (c) a.b', 'c++', '[c++] (c) a.b'],
    ['axb a.b', 'a.b', 'axb [a.b]'],
    ['없는 글', '찾기', '없는 글'],
    ['그대로', '', '그대로'],
  ])('%s에서 %s', (text, keyword, expected) => {
    expect(marked(text, keyword)).toBe(expected)
  })
})
