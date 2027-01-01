import { onBeforeUnmount, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useAlertStore } from '@/stores/alert'

const INTERVAL_MS = 60_000

// 로그인해 있는 동안 1분마다 읽지 않은 알림이 있는지 확인한다. 보이지 않는 탭은 쉬고, 돌아오면 바로 확인한다
export function useAlertPolling() {
  const auth = useAuthStore()
  const alerts = useAlertStore()

  function check() {
    if (auth.isAuthenticated && !document.hidden) void alerts.refreshCount()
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
      alerts.reset()
      check()
    },
    { immediate: true },
  )
}
