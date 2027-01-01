<script setup lang="ts">
import { computed } from 'vue'
import { Bell } from '@lucide/vue'
import { useAuthStore } from '@/stores/auth'
import { useNotificationStore } from '@/stores/notification'

// 화면 오른쪽 위의 알림 버튼. 누르면 NotificationPanel이 열린다. 로그인했을 때만 그린다
const auth = useAuthStore()
const notifications = useNotificationStore()
const unread = computed(() => notifications.unreadCount)
</script>

<template>
  <button
    v-if="auth.isAuthenticated"
    type="button"
    :aria-label="unread > 0 ? `알림, 읽지 않은 알림 ${unread}개` : '알림'"
    aria-haspopup="dialog"
    aria-controls="notification-panel"
    :aria-expanded="notifications.isOpen"
    class="relative inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent lg:size-10 lg:border lg:border-line lg:bg-elevated"
    :class="notifications.isOpen ? 'text-accent' : 'text-fg-2 hover:text-fg'"
    @click="notifications.isOpen ? notifications.close() : notifications.open()"
  >
    <Bell :size="20" aria-hidden="true" />
    <span
      v-if="unread > 0"
      class="absolute top-0.5 right-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-on-accent lg:-top-1 lg:-right-1"
      aria-hidden="true"
    >
      {{ unread > 99 ? '99+' : unread }}
    </span>
  </button>
</template>
