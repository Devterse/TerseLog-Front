<script setup lang="ts">
import { computed, ref, watch, type Component } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { Bell, CalendarDays, ChevronRight, LogOut, Moon, Settings, Shield } from '@lucide/vue'
import BaseAvatar from '@/components/base/BaseAvatar.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import UnreadDot from '@/components/menu/UnreadDot.vue'
import { useAccountActions } from '@/composables/useAccountActions'
import { useAuthStore } from '@/stores/auth'
import { useNotificationStore } from '@/stores/notification'

// 휴대폰 위쪽 줄 왼쪽의 사용자 버튼과, 누르면 아래에서 올라오는 내 메뉴. 로그인했을 때만 그린다
interface Row {
  label: string
  icon: Component
  to?: string
  action?: () => void
  note?: string
  // 다른 화면이나 창으로 넘어가면 오른쪽에 화살표를 그린다
  arrow?: boolean
  danger?: boolean
}

const route = useRoute()
const auth = useAuthStore()
const notifications = useNotificationStore()
const { isDark, toggleTheme, logout } = useAccountActions()
const open = ref(false)

const unread = computed(() => notifications.unreadCount)
const groups = computed<Row[][]>(() => [
  [
    { label: '일정 관리', icon: CalendarDays, to: '/schedule', arrow: true },
    {
      label: '알림',
      icon: Bell,
      action: () => void notifications.open(),
      note: unread.value > 0 ? `새 알림 ${unread.value}개` : undefined,
      arrow: true,
    },
  ],
  [
    { label: '설정', icon: Settings, to: '/settings', arrow: true },
    ...(auth.isAdmin ? [{ label: '관리자', icon: Shield, to: '/admin', arrow: true }] : []),
    { label: '화면 모양', icon: Moon, action: toggleTheme, note: isDark.value ? '어둡게' : '밝게' },
  ],
  [{ label: '로그아웃', icon: LogOut, action: signOut, danger: true }],
])

function signOut() {
  open.value = false
  void logout()
}

watch(() => route.fullPath, () => (open.value = false))
// 알림을 누르면 알림 창이 대신 올라온다
watch(() => notifications.isOpen, () => (open.value = false))
</script>

<template>
  <template v-if="auth.isAuthenticated && auth.user">
    <button
      type="button"
      :aria-label="unread > 0 ? `내 메뉴, 읽지 않은 알림 ${unread}개` : '내 메뉴'"
      aria-haspopup="dialog"
      :aria-expanded="open"
      class="relative inline-flex size-11 cursor-pointer items-center justify-center rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-accent"
      @click="open = true"
    >
      <BaseAvatar :name="auth.user.nickname" size="lg" />
      <UnreadDot />
    </button>

    <BaseModal :open="open" size="lg" title="내 메뉴" @close="open = false">
      <div class="flex items-center gap-3.5 rounded-3xl bg-surface-2 px-5 py-4">
        <BaseAvatar :name="auth.user.nickname" size="xl" />
        <div class="min-w-0">
          <p class="truncate text-[17px] font-semibold text-fg">{{ auth.user.nickname }}</p>
          <p class="truncate text-sm text-muted">{{ auth.user.email }}</p>
        </div>
      </div>
      <ul v-for="(rows, index) in groups" :key="index" class="mt-3.5 overflow-hidden rounded-3xl bg-surface-2">
        <li v-for="(row, i) in rows" :key="row.label">
          <component
            :is="row.to ? RouterLink : 'button'"
            :to="row.to"
            :type="row.to ? undefined : 'button'"
            class="flex w-full cursor-pointer items-center gap-4 pl-5 text-left text-base outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset"
            :class="row.danger ? 'text-danger' : 'text-fg'"
            @click="row.to ? (open = false) : row.action?.()"
          >
            <component :is="row.icon" :size="22" :stroke-width="1.75" class="shrink-0" aria-hidden="true" />
            <span class="flex min-h-[54px] flex-1 items-center gap-2 pr-4" :class="i > 0 && 'border-t border-line-strong'">
              <span class="flex-1">{{ row.label }}</span>
              <span v-if="row.note" class="text-sm text-muted">{{ row.note }}</span>
              <ChevronRight v-if="row.arrow" :size="18" class="text-muted" aria-hidden="true" />
            </span>
          </component>
        </li>
      </ul>
    </BaseModal>
  </template>
</template>
