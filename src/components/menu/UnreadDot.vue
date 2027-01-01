<script setup lang="ts">
import { useNotificationStore } from '@/stores/notification'

// 읽지 않은 알림이 있을 때 아이콘 버튼 오른쪽 위에 찍는 점. 개수는 종 버튼의 이름이 알려 준다
const notifications = useNotificationStore()
</script>

<template>
  <span v-if="notifications.unreadCount > 0" class="absolute top-2 right-2 size-2.5 rounded-full bg-accent" aria-hidden="true" />
</template>
