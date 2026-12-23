import { api } from '@/api/client'
import type { ImageResponse, ResponseDto } from '@/types/api'

export const imageApi = {
  async upload(file: File): Promise<ResponseDto<ImageResponse>> {
    const formData = new FormData()
    formData.append('file', file)
    return api.post<ImageResponse>('/api/v1/images', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 30000,
    })
  },

  remove(filename: string): Promise<ResponseDto<void>> {
    return api.delete<void>(`/api/v1/images/${encodeURIComponent(filename)}`)
  },
}
