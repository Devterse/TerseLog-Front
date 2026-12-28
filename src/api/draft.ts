import { api } from '@/api/client'
import type {
  PostDraftResponse,
  PostDraftSaveRequest,
  PostDraftSummaryResponse,
  ResponseDto,
} from '@/types/api'

// 내 임시저장(쓰는 중인 새 글). 게시하면 postApi.create가 draftId로 함께 지운다
export const draftApi = {
  getList(): Promise<ResponseDto<PostDraftSummaryResponse[]>> {
    return api.get<PostDraftSummaryResponse[]>('/api/v1/drafts')
  },

  get(draftId: number): Promise<ResponseDto<PostDraftResponse>> {
    return api.get<PostDraftResponse>(`/api/v1/drafts/${draftId}`)
  },

  create(payload: PostDraftSaveRequest): Promise<ResponseDto<number>> {
    return api.post<number>('/api/v1/drafts', payload)
  },

  update(draftId: number, payload: PostDraftSaveRequest): Promise<ResponseDto<void>> {
    return api.put<void>(`/api/v1/drafts/${draftId}`, payload)
  },

  remove(draftId: number): Promise<ResponseDto<void>> {
    return api.delete<void>(`/api/v1/drafts/${draftId}`)
  },
}
