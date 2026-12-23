import { onMounted, onUnmounted, ref, type Ref } from 'vue'

// 페이지 스크롤 진행률(0~100). 스크롤뿐 아니라 창 크기·문서 높이(이미지 로드, 댓글 펼침 등)가 바뀔 때도 다시 계산한다
export function useReadProgress(): Ref<number> {
  const progress = ref(0)
  let bodyObserver: ResizeObserver | null = null

  function update() {
    const scrollTop = window.scrollY
    const docHeight = document.documentElement.scrollHeight - window.innerHeight
    if (docHeight <= 0) {
      progress.value = 0
      return
    }
    progress.value = Math.min(100, Math.max(0, (scrollTop / docHeight) * 100))
  }

  onMounted(() => {
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update, { passive: true })
    if (typeof ResizeObserver !== 'undefined') {
      bodyObserver = new ResizeObserver(() => update())
      bodyObserver.observe(document.body)
    }
    update()
  })

  onUnmounted(() => {
    window.removeEventListener('scroll', update)
    window.removeEventListener('resize', update)
    bodyObserver?.disconnect()
    bodyObserver = null
  })

  return progress
}
