<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router'
import BaseButton from '@/components/base/BaseButton.vue'
import ErrorState from '@/components/base/ErrorState.vue'
import LoadingState from '@/components/base/LoadingState.vue'
import { useNotificationStore } from '@/stores/notification'
import type { NotificationResponse } from '@/types/api'
import { formatDay, koreaNow } from '@/utils/calendar'
import { formatRelativeTime } from '@/utils/date'
import { LEAD_MESSAGE } from '@/utils/reminder'

const router = useRouter()
const notifications = useNotificationStore()

function when(item: NotificationResponse) {
  const today = koreaNow().date
  const day = item.date === today ? '오늘' : formatDay(item.date, today)
  // 지난 날의 알림에 '1시간 뒤에 시작해요'가 남지 않게 한다
  return `${day} ${item.time ?? '종일'} · ${item.date < today ? '지난 일정이에요' : LEAD_MESSAGE[item.lead]}`
}

function openItem(item: NotificationResponse) {
  // 읽음 표시가 실패해도 일정은 열고, 다음에 다시 읽으면 된다
  notifications.read(item).catch(() => {})
  notifications.close()
  // force: 같은 알림을 다시 눌러 주소가 그대로여도 그날로 다시 간다
  void router.push({ name: 'schedule', query: { date: item.date }, force: true })
}
</script>

<template>
  <div>
    <ErrorState v-if="notifications.error" :message="notifications.error">
      <template #action><BaseButton variant="secondary" @click="notifications.load()">다시 시도</BaseButton></template>
    </ErrorState>
    <LoadingState v-else-if="!notifications.items" />
    <p v-else-if="notifications.items.length === 0" class="py-10 text-center text-sm text-muted">아직 알림이 없어요.</p>
    <ul v-else class="thin-scroll flex max-h-[min(420px,50dvh)] flex-col gap-1 overflow-y-auto">
      <li v-for="item in notifications.items" :key="item.id">
        <button
          type="button"
          class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-3.5 py-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset"
          :class="item.read ? 'hover:bg-surface-2' : 'bg-accent/12'"
          @click="openItem(item)"
        >
          <span class="min-w-0">
            <span class="block text-[15px] font-semibold wrap-anywhere text-fg">{{ item.title }}</span>
            <span class="mt-0.5 block text-[13px] text-fg-2">{{ when(item) }}</span>
          </span>
          <span class="shrink-0 text-xs text-muted">
            <span v-if="!item.read" class="sr-only">읽지 않음,</span>
            {{ formatRelativeTime(item.createAt) }}
          </span>
        </button>
      </li>
    </ul>
    <RouterLink
      to="/settings#settings-alert"
      class="mx-auto mt-3 block w-fit rounded-lg px-3 py-2 text-sm text-fg-2 outline-none hover:text-fg focus-visible:ring-2 focus-visible:ring-accent"
      @click="notifications.close()"
    >
      알림 설정
    </RouterLink>
  </div>
</template>
