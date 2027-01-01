import { nextTick, onBeforeUnmount, type Ref } from 'vue'

// 버튼 옆에 뜨는 창(알림 창, 내 메뉴)의 포커스와 닫기. Esc나 바깥을 누르면 close를 부른다.
// 여는 버튼에는 aria-controls="창의 id"를 단다. 그 버튼은 스스로 여닫으므로 바깥으로 보지 않는다
export function usePopover(panelId: string, panelRef: Ref<HTMLElement | null>, close: () => void) {
  let previousFocus: HTMLElement | null = null

  function onPointerDown(e: PointerEvent) {
    const target = e.target as Element
    if (!panelRef.value?.contains(target) && !target.closest(`[aria-controls="${panelId}"]`)) close()
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape') return
    close()
    previousFocus?.focus()
  }

  function onHide() {
    document.removeEventListener('pointerdown', onPointerDown)
    document.removeEventListener('keydown', onKeydown)
  }

  async function onShow() {
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeydown)
    await nextTick()
    panelRef.value?.focus()
  }

  onBeforeUnmount(onHide)
  return { onShow, onHide }
}
