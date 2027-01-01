import { computed } from 'vue'
import { isNavigationFailure, NavigationFailureType, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useThemeStore } from '@/stores/theme'
import { useToastStore } from '@/stores/toast'
import { getErrorMessage } from '@/utils/error'

// 사이드바(AccountMenu)와 휴대폰의 내 메뉴(AccountSheet)가 함께 쓰는 테마 전환과 로그아웃
export function useAccountActions() {
  const router = useRouter()
  const auth = useAuthStore()
  const theme = useThemeStore()
  const toast = useToastStore()

  const isDark = computed(() => theme.mode === 'dark')

  async function logout() {
    // 먼저 이동한다. 쓰던 글이 있어 이동을 취소하면 로그아웃도 하지 않는다
    const failure = await router.push({ name: 'home' })
    if (isNavigationFailure(failure, NavigationFailureType.aborted)) return
    try {
      await auth.logout()
      toast.info('로그아웃되었습니다.')
      await router.push({ name: 'login' })
    } catch (err) {
      toast.error(getErrorMessage(err, '로그아웃하지 못했습니다. 다시 시도해 주세요.'))
    }
  }

  return { isDark, toggleTheme: theme.toggle, logout }
}
