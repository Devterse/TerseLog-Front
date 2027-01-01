import { ref } from 'vue'
import { defineStore } from 'pinia'
import { notificationApi } from '@/api/notification'
import type { NotificationResponse } from '@/types/api'
import { getErrorMessage } from '@/utils/error'
import { latestCall } from '@/utils/latestCall'

// 일정 알림. 종 모양의 점(unreadCount)과 알림 창이 함께 쓴다
export const useNotificationStore = defineStore('notification', () => {
  const unreadCount = ref(0)
  const isOpen = ref(false)
  const items = ref<NotificationResponse[] | null>(null)
  const error = ref<string | null>(null)
  const nextCount = latestCall()
  const nextLoad = latestCall()

  async function load() {
    const isLatest = nextLoad()
    error.value = null
    try {
      const { data } = await notificationApi.getRecent()
      if (isLatest()) items.value = data
    } catch (err) {
      if (isLatest()) error.value = getErrorMessage(err, '알림을 불러오지 못했습니다.')
    }
  }

  // 1분마다 부르는 조회라 실패해도 알리지 않고 지난 값을 둔다
  async function refreshCount() {
    const isLatest = nextCount()
    try {
      const { data } = await notificationApi.getUnreadCount()
      if (isLatest()) unreadCount.value = data
    } catch {
      // 다음 차례에 다시 확인한다
    }
  }

  async function open() {
    isOpen.value = true
    await Promise.all([load(), refreshCount()])
  }

  function close() {
    isOpen.value = false
  }

  async function read(item: NotificationResponse) {
    if (item.read) return
    await notificationApi.read(item.id)
    item.read = true
    await refreshCount()
  }

  async function readAll() {
    await notificationApi.readAll()
    items.value?.forEach((item) => (item.read = true))
    await refreshCount()
  }

  // 로그아웃하면 앞사람의 알림을 남기지 않는다
  function reset() {
    nextCount()
    nextLoad()
    unreadCount.value = 0
    items.value = null
    close()
  }

  return { unreadCount, isOpen, items, error, load, refreshCount, open, close, read, readAll, reset }
})
