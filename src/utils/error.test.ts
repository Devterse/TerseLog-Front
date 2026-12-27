import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { describe, expect, it } from 'vitest'
import { getErrorMessage, normalizeApiError } from '@/utils/error'

function httpError(status: number, data: unknown, headers: Record<string, string> = {}) {
  const config = {} as InternalAxiosRequestConfig
  const response: AxiosResponse = { status, data, statusText: '', headers, config }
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

  it('연결 오류 문구는 방문자가 할 수 있는 일을 알려 준다', () => {
    const { message } = normalizeApiError(new AxiosError('Network Error'))

    expect(message).toContain('인터넷 연결을 확인')
    expect(message).not.toContain('백엔드')
  })

  it('백엔드 형식이 아닌 응답(프록시 HTML 등)은 HTTP 상태로 표시한다', () => {
    expect(normalizeApiError(httpError(502, '<html>'))).toMatchObject({ status: 502, code: 'HTTP_502' })
  })
})

describe('getErrorMessage의 오류 번호', () => {
  const body = { code: '9999', message: '서버 오류', data: null }

  it('서버 오류(5xx)면 문의할 때 쓸 오류 번호를 붙인다', () => {
    const err = normalizeApiError(httpError(500, { ...body, status: 500, traceId: 'abc123' }))

    expect(getErrorMessage(err, '실패')).toBe('서버 오류\n오류 번호: abc123')
  })

  it('본문이 백엔드 형식이 아니면 X-Trace-Id 헤더의 번호를 쓴다', () => {
    const err = normalizeApiError(
      httpError(500, { status: 500, error: 'Internal Server Error' }, { 'x-trace-id': 'def456' }),
    )

    expect(getErrorMessage(err, '실패')).toContain('오류 번호: def456')
  })

  it('입력·로그인 오류 같은 4xx에는 붙이지 않는다', () => {
    const err = normalizeApiError(httpError(400, { ...body, status: 400, traceId: 'abc123' }))

    expect(getErrorMessage(err, '실패')).toBe('서버 오류')
  })

  it('번호가 없는 서버 오류(프록시 등)는 문구만 보여준다', () => {
    const err = normalizeApiError(httpError(502, '<html>'))

    expect(getErrorMessage(err, '실패')).not.toContain('오류 번호')
  })
})
