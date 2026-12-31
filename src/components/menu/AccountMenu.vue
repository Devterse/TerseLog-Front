<script setup lang="ts">
import { computed } from 'vue'
import { isNavigationFailure, NavigationFailureType, RouterLink, useRouter } from 'vue-router'
import { LogOut, Moon, Shield, Sun } from '@lucide/vue'
import BaseAvatar from '@/components/base/BaseAvatar.vue'
import IconButton from '@/components/base/IconButton.vue'
import { useAuthStore } from '@/stores/auth'
import { useThemeStore } from '@/stores/theme'
import { useToastStore } from '@/stores/toast'
import { getErrorMessage } from '@/utils/error'

const router = useRouter()
const auth = useAuthStore()
const theme = useThemeStore()
const toast = useToastStore()

const isDark = computed(() => theme.mode === 'dark')

async function handleLogout() {
  // 먼저 이동한다. 쓰던 글이 있어 이동을 취소하면 로그아웃도 하지 않는다
  const failure = await router.push({ name: 'home' })
  if (isNavigationFailure(failure, NavigationFailureType.aborted)) return
  try {
    await auth.logout()
    toast.info('로그아웃되었습니다.')
  } catch (err) {
    toast.error(getErrorMessage(err, '로그아웃하지 못했습니다. 다시 시도해 주세요.'))
  }
}
</script>

<template>
  <div class="flex min-h-12 items-center pl-1.5">
    <template v-if="auth.isAuthenticated && auth.user">
      <RouterLink
        to="/settings"
        class="mr-auto inline-flex h-11 min-w-0 items-center gap-2 rounded-xl pr-1 text-[15px] font-semibold text-fg outline-none focus-visible:ring-2 focus-visible:ring-accent"
        :aria-label="`${auth.user.nickname} 계정 설정`"
      >
        <BaseAvatar :name="auth.user.nickname" size="lg" />
        <span class="truncate">{{ auth.user.nickname }}</span>
      </RouterLink>
      <IconButton v-if="auth.isAdmin" to="/admin" label="관리자" size="lg">
        <Shield :size="19" aria-hidden="true" />
      </IconButton>
    </template>

    <!-- 첫 복원이 끝나 로그인 여부를 알 때까지는 비워 둔다. 회원가입은 로그인 화면에 있다 -->
    <RouterLink
      v-else-if="auth.initialized || auth.restoreAttempted"
      to="/login"
      class="mr-auto inline-flex h-11 items-center rounded-xl px-2 text-[15px] font-semibold text-fg outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      로그인
    </RouterLink>
    <span v-else class="mr-auto" />

    <IconButton :label="isDark ? '라이트 모드로 전환' : '다크 모드로 전환'" size="lg" @click="theme.toggle()">
      <Sun v-if="isDark" :size="19" aria-hidden="true" />
      <Moon v-else :size="19" aria-hidden="true" />
    </IconButton>
    <IconButton v-if="auth.isAuthenticated && auth.user" label="로그아웃" size="lg" tone="danger" @click="handleLogout">
      <LogOut :size="19" aria-hidden="true" />
    </IconButton>
  </div>
</template>
