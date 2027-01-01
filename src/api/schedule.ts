import { api } from '@/api/client'
import type { ResponseDto, ScheduleResponse, ScheduleSaveRequest } from '@/types/api'

export const scheduleApi = {
  // 양 끝을 포함해 최대 100일
  getBetween(from: string, to: string): Promise<ResponseDto<ScheduleResponse[]>> {
    return api.get<ScheduleResponse[]>('/api/v1/schedules', { params: { from, to } })
  },

  create(payload: ScheduleSaveRequest): Promise<ResponseDto<number>> {
    return api.post<number>('/api/v1/schedules', payload)
  },

  update(scheduleId: number, payload: ScheduleSaveRequest): Promise<ResponseDto<void>> {
    return api.put<void>(`/api/v1/schedules/${scheduleId}`, payload)
  },

  remove(scheduleId: number): Promise<ResponseDto<void>> {
    return api.delete<void>(`/api/v1/schedules/${scheduleId}`)
  },
}
