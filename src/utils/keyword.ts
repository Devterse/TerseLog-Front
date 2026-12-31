// 글에서 찾은 말을 표시하려고 글을 조각으로 나눈다. 서버 검색처럼 대소문자를 가리지 않는다.
// 글자를 그대로 나누기만 하므로 화면에서는 {{ }}로 그린다(v-html 없이)
export function splitByKeyword(text: string, keyword: string): { text: string; match: boolean }[] {
  if (!keyword) return [{ text, match: false }]
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return text
    .split(new RegExp(`(${escaped})`, 'gi'))
    .map((part, i) => ({ text: part, match: i % 2 === 1 }))
    .filter((part) => part.text)
}
