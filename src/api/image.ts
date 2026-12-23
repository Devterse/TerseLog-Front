import { apiClient } from '@/api/client'
import type { ImageResponse, ResponseDto } from '@/types/api'

export const imageApi = {
  async upload(file: File): Promise<ResponseDto<ImageResponse>> {
    const formData = new FormData()
    formData.append('file', file)
    const { data } = await apiClient.post<ResponseDto<ImageResponse>>('/api/v1/images', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 30000,
    })
    return data
  },

  async remove(filename: string): Promise<ResponseDto<void>> {
    const { data } = await apiClient.delete<ResponseDto<void>>(
      `/api/v1/images/${encodeURIComponent(filename)}`,
    )
    return data
  },
}
