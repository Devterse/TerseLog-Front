<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { Bell, CalendarDays, LogOut, Moon, Shield, Sun } from '@lucide/vue'
import BaseAvatar from '@/components/base/BaseAvatar.vue'
import IconButton from '@/components/base/IconButton.vue'
import UnreadDot from '@/components/menu/UnreadDot.vue'
import { useAccountActions } from '@/composables/useAccountActions'
import { useAuthStore } from '@/stores/auth'
import { useNotificationStore } from '@/stores/notification'

// 로그인한 휴대폰 화면에서는 AccountSheet가 대신한다
const route = useRoute()
const auth = useAuthStore()
const notifications = useNotificationStore()
const { isDark, toggleTheme, logout } = useAccountActions()

const themeLabel = computed(() => (isDark.value ? '라이트 모드로 전환' : '다크 모드로 전환'))
</script>

<template>
  <div v-if="auth.isAuthenticated && auth.user" class="flex flex-col gap-1.5">
    <RouterLink
      to="/settings"
      class="ml-1.5 inline-flex h-11 min-w-0 items-center gap-2.5 self-start rounded-xl pr-2 text-[15px] font-semibold text-fg outline-none focus-visible:ring-2 focus-visible:ring-accent"
      :aria-label="`${auth.user.nickname} 계정 설정`"
    >
      <BaseAvatar :name="auth.user.nickname" size="lg" />
      <span class="truncate">{{ auth.user.nickname }}</span>
    </RouterLink>
    <div class="flex justify-between">
      <IconButton to="/schedule" label="일정" size="xl" :active="route.name === 'schedule'">
        <CalendarDays :size="20" aria-hidden="true" />
      </IconButton>
      <IconButton
        :label="notifications.unreadCount > 0 ? `알림, 읽지 않은 알림 ${notifications.unreadCount}개` : '알림'"
        size="xl"
        :active="notifications.isOpen"
        aria-haspopup="dialog"
        aria-controls="notification-panel"
        :aria-expanded="notifications.isOpen"
        @click="notifications.isOpen ? notifications.close() : notifications.open()"
      >
        <Bell :size="20" aria-hidden="true" />
        <UnreadDot />
      </IconButton>
      <IconButton v-if="auth.isAdmin" to="/admin" label="관리자" size="xl" :active="route.name === 'admin'">
        <Shield :size="20" aria-hidden="true" />
      </IconButton>
      <IconButton :label="themeLabel" size="xl" @click="toggleTheme()">
        <component :is="isDark ? Sun : Moon" :size="20" aria-hidden="true" />
      </IconButton>
      <IconButton label="로그아웃" size="xl" tone="danger" @click="logout">
        <LogOut :size="20" aria-hidden="true" />
      </IconButton>
    </div>
  </div>

  <!-- 회원가입은 로그인 화면에 있다 -->
  <div v-else class="flex min-h-12 items-center pl-1.5">
    <RouterLink
      to="/login"
      class="mr-auto inline-flex h-11 items-center rounded-xl px-2 text-[15px] font-semibold text-fg outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      로그인
    </RouterLink>
    <IconButton :label="themeLabel" size="xl" @click="toggleTheme()">
      <component :is="isDark ? Sun : Moon" :size="20" aria-hidden="true" />
    </IconButton>
  </div>
</template>
