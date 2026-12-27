import axios from 'axios'
import type { ResponseDto, ValidationError } from '@/types/api'

export class ApiError extends Error {
  status: number
  code: string
  fieldErrors: Record<string, string>
  validationErrors: ValidationError[]
  traceId: string | null

  constructor(
    message: string,
    status = 0,
    code = 'NETWORK_ERROR',
    validationErrors: ValidationError[] = [],
    traceId: string | null = null,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.validationErrors = validationErrors
    this.traceId = traceId
    this.fieldErrors = validationErrors.reduce<Record<string, string>>((acc, err) => {
      if (!acc[err.field]) {
        acc[err.field] = err.message
      }
      return acc
    }, {})
  }
}

export function normalizeApiError(err: unknown): ApiError {
  if (err instanceof ApiError) {
    return err
  }

  if (axios.isAxiosError(err)) {
    const body = err.response?.data as ResponseDto<unknown> | undefined
    const status = err.response?.status ?? 0
    // 서버의 필터 단계 오류는 본문이 ResponseDto가 아니어서 헤더에만 있다
    const traceId: string | null = body?.traceId ?? err.response?.headers['x-trace-id'] ?? null

    if (body && typeof body === 'object' && typeof body.message === 'string') {
      const validationErrors =
        body.code === '1001' && Array.isArray(body.data)
          ? (body.data as ValidationError[])
          : []
      return new ApiError(body.message, body.status ?? status, body.code ?? 'UNKNOWN', validationErrors, traceId)
    }

    if (!err.response) {
      return new ApiError(
        '서버에 연결할 수 없습니다. 인터넷 연결을 확인하고 잠시 후 다시 시도해 주세요.',
        0,
        'NETWORK_ERROR',
      )
    }

    return new ApiError(`요청 처리 중 오류가 발생했습니다. (HTTP ${status})`, status, `HTTP_${status}`, [], traceId)
  }

  if (err instanceof Error) {
    return new ApiError(err.message)
  }

  return new ApiError('알 수 없는 오류가 발생했습니다.')
}

export const TRACE_ID_LABEL = '오류 번호:'

// 화면에 보여줄 오류 문구. ApiError(Error 하위)·Error면 message, 그 밖에는 fallback.
// 서버 오류(5xx)면 사용자가 문의할 때 알려 줄 오류 번호를 다음 줄에 붙인다
export function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError && err.status >= 500 && err.traceId) {
    return `${err.message || fallback}\n${TRACE_ID_LABEL} ${err.traceId}`
  }
  return err instanceof Error && err.message ? err.message : fallback
}
