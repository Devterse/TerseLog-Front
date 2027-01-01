import { onBeforeUnmount, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useNotificationStore } from '@/stores/notification'

const INTERVAL_MS = 60_000

// 로그인해 있는 동안 1분마다 읽지 않은 알림이 있는지 확인한다. 보이지 않는 탭은 쉬고, 돌아오면 바로 확인한다
export function useNotificationPolling() {
  const auth = useAuthStore()
  const notifications = useNotificationStore()

  function check() {
    if (auth.isAuthenticated && !document.hidden) void notifications.refreshCount()
  }

  const timer = window.setInterval(check, INTERVAL_MS)
  document.addEventListener('visibilitychange', check)
  onBeforeUnmount(() => {
    window.clearInterval(timer)
    document.removeEventListener('visibilitychange', check)
  })

  watch(
    () => auth.isAuthenticated && auth.user?.id,
    () => {
      notifications.reset()
      check()
    },
    { immediate: true },
  )
}
