import { onBeforeUnmount, ref } from 'vue'

// 휴대폰의 sticky 헤더 아래에서 글을 읽기 시작하는 높이
const READING_LINE_PX = 120

// 화면에 보이는 섹션 중 가장 위의 것을 활성으로 표시하고, goTo(id)로 해당 섹션까지 스크롤한다.
// start()는 섹션 DOM이 있는 시점(onMounted)에 부르고, 섹션이 나중에 생기면 refresh()로 다시 관찰한다.
// 언마운트 시 리스너·타이머·observer를 정리한다.
// headings: id가 섹션 전체가 아니라 제목이면 true. 제목이 화면 밖으로 올라가도 다음 제목이 올 때까지 그 제목이 활성이다
export function useScrollSpy(ids: readonly string[], options: { headings?: boolean } = {}) {
  const activeId = ref<string>(ids[0])

  function prefersReducedMotion(): boolean {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }

  // 라우터 해시 이동 대신 직접 스크롤한다(scroll-margin으로 sticky 헤더 높이만큼 띄움)
  function goTo(id: string) {
    const el = document.getElementById(id)
    if (!el) return
    activeId.value = id
    // 스크롤이 실제로 끝날 때까지 클릭한 섹션을 활성으로 고정한다.
    // 이미 목표 위치이거나 문서 끝이라 더 움직이지 않으면 스크롤 이벤트가 오지 않으므로 lock을 걸지 않는다
    // (활성은 클릭한 섹션으로 둔 채, 다음 사용자 스크롤부터 다시 따라간다)
    if (willScroll(el)) startLock()
    else releaseLock()
    el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
    el.focus({ preventScroll: true })
  }

  // scrollIntoView(block: start)가 실제로 창을 움직일지 계산한다(scroll-margin-top 반영, 0~문서 끝으로 제한)
  function willScroll(el: HTMLElement): boolean {
    const marginTop = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
    const target = el.getBoundingClientRect().top + window.scrollY - marginTop
    const clamped = Math.min(Math.max(target, 0), maxScroll)
    return Math.abs(clamped - window.scrollY) > 2
  }

  // 메뉴 클릭 lock: scrollend(지원 시)로 푼다. 미지원이면 첫 scroll 이벤트를 받은 뒤부터
  // scroll이 IDLE_MS 동안 멈추면 푼다(느린 프레임에서 첫 이벤트가 늦게 와도 먼저 풀리지 않게).
  // MAX_LOCK_MS 뒤에는 무조건 푼다.
  const IDLE_MS = 120
  const MAX_LOCK_MS = 3000
  const supportsScrollEnd = typeof window !== 'undefined' && 'onscrollend' in window
  let locked = false
  let idleTimer: ReturnType<typeof setTimeout> | undefined
  let maxTimer: ReturnType<typeof setTimeout> | undefined

  function onLockScroll() {
    clearTimeout(idleTimer)
    idleTimer = setTimeout(releaseLock, IDLE_MS)
  }

  function startLock() {
    releaseLock()
    locked = true
    if (supportsScrollEnd) window.addEventListener('scrollend', releaseLock)
    else window.addEventListener('scroll', onLockScroll, { passive: true })
    maxTimer = setTimeout(releaseLock, MAX_LOCK_MS)
  }

  // 풀 때 활성을 다시 계산하지 않는다(클릭한 섹션을 유지). 다음 스크롤부터 다시 따라간다
  function releaseLock() {
    locked = false
    clearTimeout(idleTimer)
    clearTimeout(maxTimer)
    idleTimer = undefined
    maxTimer = undefined
    window.removeEventListener('scroll', onLockScroll)
    window.removeEventListener('scrollend', releaseLock)
  }

  // 페이지 맨 아래에 닿으면 마지막 섹션을 활성으로 한다(아래쪽 섹션은 관찰 영역까지 올라오지 못함)
  const visible = new Set<string>()
  let observer: IntersectionObserver | null = null
  // 섹션 DOM 대기 중 언마운트되면 그 뒤에 observer를 다시 만들지 않는다
  let unmounted = false

  // 문서가 실제로 스크롤될 때만 맨 아래 규칙을 쓴다(짧은 페이지는 처음부터 맨 아래라 첫 섹션이 활성이어야 함)
  function isAtBottom(): boolean {
    const { scrollHeight } = document.documentElement
    const canScroll = scrollHeight > window.innerHeight + 8
    return canScroll && window.innerHeight + window.scrollY >= scrollHeight - 2
  }

  function updateActive() {
    // lock 중에는 맨 아래 규칙도 관찰 결과도 적용하지 않는다
    if (locked) return
    if (isAtBottom()) {
      activeId.value = ids[ids.length - 1]
      return
    }
    const current = options.headings ? lastPassedHeading() : ids.find((id) => visible.has(id))
    if (current) activeId.value = current
  }

  // 읽는 자리(관찰 영역의 위쪽 끝)를 이미 지난 마지막 제목. 첫 제목 전이면 첫 제목
  function lastPassedHeading(): string {
    const passed = ids.filter((id) => {
      const el = document.getElementById(id)
      return el !== null && el.getBoundingClientRect().top <= READING_LINE_PX
    })
    return passed[passed.length - 1] ?? ids[0]
  }

  function observeSections() {
    observer?.disconnect()
    visible.clear()
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id)
          else visible.delete(entry.target.id)
        }
        updateActive()
      },
      { rootMargin: `-${READING_LINE_PX}px 0px -55% 0px` },
    )
    for (const id of ids) {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    }
  }

  function start() {
    window.addEventListener('scroll', updateActive, { passive: true })
    observeSections()
  }

  function refresh() {
    if (unmounted) return
    observeSections()
  }

  onBeforeUnmount(() => {
    unmounted = true
    window.removeEventListener('scroll', updateActive)
    releaseLock()
    observer?.disconnect()
    observer = null
  })

  return { activeId, goTo, start, refresh }
}
