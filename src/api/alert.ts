import { api } from '@/api/client'
import type { AlertResponse, AlertSetting, ResponseDto } from '@/types/api'

export const alertApi = {
  // 최근 30개
  getRecent(): Promise<ResponseDto<AlertResponse[]>> {
    return api.get<AlertResponse[]>('/api/v1/alerts')
  },

  getUnreadCount(): Promise<ResponseDto<number>> {
    return api.get<number>('/api/v1/alerts/unread-count')
  },

  read(alertId: number): Promise<ResponseDto<void>> {
    return api.patch<void>(`/api/v1/alerts/${alertId}/read`)
  },

  readAll(): Promise<ResponseDto<void>> {
    return api.patch<void>('/api/v1/alerts/read')
  },

  getSetting(): Promise<ResponseDto<AlertSetting>> {
    return api.get<AlertSetting>('/api/v1/alerts/settings')
  },

  updateSetting(payload: AlertSetting): Promise<ResponseDto<void>> {
    return api.put<void>('/api/v1/alerts/settings', payload)
  },
}
