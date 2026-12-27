// 같은 사이트 안의 경로만 허용한다. '//host'와 '/\host'는 브라우저가 다른 사이트 주소로 읽으므로 막는다
export function safeRedirect(value: unknown): string {
  return typeof value === 'string' && /^\/(?![/\\])/.test(value) ? value : '/'
}
