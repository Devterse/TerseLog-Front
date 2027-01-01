import { computed, type Component } from 'vue'
import { isNavigationFailure, NavigationFailureType, useRouter } from 'vue-router'
import { Bell, CalendarDays, LogOut, Moon, Settings, Shield } from '@lucide/vue'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import { useThemeStore } from '@/stores/theme'
import { useToastStore } from '@/stores/toast'
import { getErrorMessage } from '@/utils/error'

interface AccountMenuRow {
  label: string
  icon: Component
  // 화면으로 가면 to, 그 밖의 동작이면 action
  to?: string
  action?: () => void
  note?: string
  // 눌러도 메뉴를 닫지 않는다
  stay?: boolean
  danger?: boolean
}

// 사이드바(AccountMenu)와 휴대폰(AccountSheet)이 함께 쓰는 내 메뉴의 항목과 동작
export function useAccountMenu() {
  const router = useRouter()
  const auth = useAuthStore()
  const settings = useSettingsStore()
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

  const groups = computed<AccountMenuRow[][]>(() => [
    [{ label: '일정 관리', icon: CalendarDays, to: '/schedule' }],
    [
      { label: '알림 설정', icon: Bell, action: () => settings.open('alert') },
      { label: '설정', icon: Settings, action: () => settings.open() },
      ...(auth.isAdmin ? [{ label: '관리자', icon: Shield, to: '/admin' }] : []),
      { label: '화면 모양', icon: Moon, action: theme.toggle, note: isDark.value ? '어둡게' : '밝게', stay: true },
    ],
    [{ label: '로그아웃', icon: LogOut, action: () => void logout(), danger: true }],
  ])

  return { groups, isDark, toggleTheme: theme.toggle }
}
