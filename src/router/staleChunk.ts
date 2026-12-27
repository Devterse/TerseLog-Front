import { START_LOCATION, type Router } from 'vue-router'

// 새 버전을 배포하면 이전 버전의 화면 파일이 없어져, 전부터 열려 있던 탭은 아직 열지 않은 화면을 불러오지 못한다.
// 이때 옮기려던 주소를 새로 열어 새 버전을 받는다(Vite가 화면 파일을 못 불러오면 vite:preloadError를 보낸다).
export function recoverFromStaleChunk(
  router: Router,
  { openPage, onOffline }: { openPage: (path: string) => void; onOffline: () => void },
) {
  let chunkError: unknown = null
  window.addEventListener('vite:preloadError', (event) => {
    chunkError = event.payload
  })

  router.onError((error, to, from) => {
    if (error !== chunkError) return
    // 방금 새로 연 화면에서도 실패하면 버전 문제가 아니다. 다시 열면 끝없이 반복된다
    if (from === START_LOCATION) return
    // 인터넷이 끊겨서 실패한 것이면 보던 화면을 유지한다
    if (!navigator.onLine) onOffline()
    else openPage(to.fullPath)
  })
}
