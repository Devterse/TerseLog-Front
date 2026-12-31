import { api, apiClient } from '@/api/client'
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

  // 공개되지 않은 이미지(나만 보기 글, 임시저장, 방금 올린 것)는 <img>로 열 수 없어 토큰을 붙여 받는다
  async getFile(filename: string): Promise<Blob> {
    const res = await apiClient.get<Blob>(`/images/${filename}`, { responseType: 'blob' })
    return res.data
  },

  remove(filename: string): Promise<ResponseDto<void>> {
    return api.delete<void>(`/api/v1/images/${encodeURIComponent(filename)}`)
  },
}
