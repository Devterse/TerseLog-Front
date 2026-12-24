import { describe, expect, it, vi } from 'vitest'
import { useSubmit } from '@/composables/useSubmit'
import { deferred } from '@/test/fakeApi'
import { ApiError } from '@/utils/error'

describe('useSubmit', () => {
  it('제출이 끝나기 전에 다시 제출하면 무시한다', async () => {
    const reply = deferred<void>()
    const action = vi.fn(() => reply.promise)
    const { submitting, submit } = useSubmit(action)

    const first = submit()
    await submit()
    expect(action).toHaveBeenCalledOnce()
    expect(submitting.value).toBe(true)

    reply.resolve()
    await first
    expect(submitting.value).toBe(false)
  })

  it('실패한 뒤에는 다시 제출할 수 있다', async () => {
    const action = vi.fn().mockRejectedValueOnce(new Error('실패')).mockResolvedValueOnce('성공')
    const { error, submit } = useSubmit(action)

    await submit()
    expect(error.value).toBe('실패')

    expect(await submit()).toBe('성공')
  })

  it('서버 검증 오류를 필드별로 채운다', async () => {
    const { fieldErrors, submit } = useSubmit(async () => {
      throw new ApiError('입력 오류', 400, '1001', [{ field: 'email', message: '이메일 형식 오류' }])
    })

    await submit()

    expect(fieldErrors).toEqual({ email: '이메일 형식 오류' })
  })
})
