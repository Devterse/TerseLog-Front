import { api } from '@/api/client'
import type { NotificationResponse, NotificationSetting, ResponseDto } from '@/types/api'

export const notificationApi = {
  // 최근 30개
  getRecent(): Promise<ResponseDto<NotificationResponse[]>> {
    return api.get<NotificationResponse[]>('/api/v1/notifications')
  },

  getUnreadCount(): Promise<ResponseDto<number>> {
    return api.get<number>('/api/v1/notifications/unread-count')
  },

  read(notificationId: number): Promise<ResponseDto<void>> {
    return api.patch<void>(`/api/v1/notifications/${notificationId}/read`)
  },

  readAll(): Promise<ResponseDto<void>> {
    return api.patch<void>('/api/v1/notifications/read')
  },

  getSetting(): Promise<ResponseDto<NotificationSetting>> {
    return api.get<NotificationSetting>('/api/v1/notifications/settings')
  },

  updateSetting(payload: NotificationSetting): Promise<ResponseDto<void>> {
    return api.put<void>('/api/v1/notifications/settings', payload)
  },
}
