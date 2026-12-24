import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { describe, expect, it } from 'vitest'
import { normalizeApiError } from '@/utils/error'

function httpError(status: number, data: unknown) {
  const config = {} as InternalAxiosRequestConfig
  const response: AxiosResponse = { status, data, statusText: '', headers: {}, config }
  return new AxiosError('원래 문구', undefined, config, null, response)
}

describe('normalizeApiError', () => {
  it('백엔드 응답의 status·code·message를 옮긴다', () => {
    const err = normalizeApiError(httpError(403, { status: 403, code: 'a022', message: '이메일 미인증' }))

    expect(err).toMatchObject({ status: 403, code: 'a022', message: '이메일 미인증' })
  })

  it('검증 오류(1001)는 필드마다 첫 문구만 남긴다', () => {
    const err = normalizeApiError(
      httpError(400, {
        status: 400,
        code: '1001',
        message: '입력 오류',
        data: [
          { field: 'email', message: '첫 오류' },
          { field: 'email', message: '둘째 오류' },
          { field: 'nickname', message: '닉네임 오류' },
        ],
      }),
    )

    expect(err.fieldErrors).toEqual({ email: '첫 오류', nickname: '닉네임 오류' })
  })

  it('응답이 없으면 네트워크 오류로 본다', () => {
    expect(normalizeApiError(new AxiosError('timeout'))).toMatchObject({ status: 0, code: 'NETWORK_ERROR' })
  })

  it('백엔드 형식이 아닌 응답(프록시 HTML 등)은 HTTP 상태로 표시한다', () => {
    expect(normalizeApiError(httpError(502, '<html>'))).toMatchObject({ status: 502, code: 'HTTP_502' })
  })
})
