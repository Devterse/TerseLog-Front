import { onBeforeUnmount, watch, type Ref } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate, type RouteLocationNormalized } from 'vue-router'
import { latestCall } from '@/utils/latestCall'

// 저장하지 않은 내용이 있으면 떠나기 전에 묻는다(앱 안 이동, 새로고침, 탭 닫기).
// 라우트 컴포넌트의 setup에서 부른다. 저장에 성공하면 이동하기 전에 dirty를 false로 만든다
// - saveFirst: 앱 안에서 이동할 때 묻기 전에 저장해 본다. 저장하지 못하면 false
export function useUnsavedGuard(dirty: Readonly<Ref<boolean>>, saveFirst?: () => Promise<boolean>) {
  const nextLeave = latestCall()
  let saving: Promise<boolean> | null = null

  async function confirmLeave(to: RouteLocationNormalized, from: RouteLocationNormalized) {
    const isLatest = nextLeave()
    // redirectedFrom: 처음 이동에서 이미 물었다. path가 같으면 화면이 그대로다
    if (!dirty.value || to.redirectedFrom || to.path === from.path) return true
    if (saveFirst) {
      saving ??= saveFirst().finally(() => (saving = null))
      const saved = await saving
      // 저장하는 동안 다른 곳을 또 눌렀으면 마지막 이동만 묻는다
      if (!isLatest()) return false
      if (saved && !dirty.value) return true
    }
    return window.confirm('저장하지 않은 내용이 있습니다. 이 화면을 떠날까요?')
  }
  onBeforeRouteLeave(confirmLeave)
  onBeforeRouteUpdate(confirmLeave)

  function onBeforeUnload(event: BeforeUnloadEvent) {
    event.preventDefault()
  }
  // 바뀐 내용이 있을 때만 등록한다(등록해 두면 브라우저의 뒤로 가기 캐시를 못 쓴다)
  watch(
    dirty,
    (isDirty) => {
      if (isDirty) window.addEventListener('beforeunload', onBeforeUnload)
      else window.removeEventListener('beforeunload', onBeforeUnload)
    },
    { immediate: true, flush: 'sync' },
  )
  onBeforeUnmount(() => window.removeEventListener('beforeunload', onBeforeUnload))
}
