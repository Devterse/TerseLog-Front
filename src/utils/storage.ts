// 브라우저에 남기는 화면 취향(테마, 사이드바 줄임). 토큰·개인정보는 넣지 않는다.
// 저장소를 막아 둔 브라우저에서는 읽기·쓰기가 오류를 던지므로 저장만 포기하고 화면은 그대로 쓴다
export function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeStored(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // 다음에 열 때 기본값으로 시작한다
  }
}
