import { describe, expect, it } from 'vitest'
import { useRequest } from '@/composables/useRequest'
import { deferred } from '@/test/fakeApi'

describe('useRequest', () => {
  it('늦게 도착한 이전 호출의 결과를 무시한다', async () => {
    const replies = [deferred<string>(), deferred<string>()]
    const { data, loading, execute } = useRequest((i: number) => replies[i].promise)

    const first = execute(0)
    const second = execute(1)
    replies[1].resolve('최신')
    await second
    replies[0].resolve('예전')
    await first

    expect(data.value).toBe('최신')
    expect(loading.value).toBe(false)
  })

  it('이전 호출이 늦게 실패해도 오류로 표시하지 않는다', async () => {
    const replies = [deferred<string>(), deferred<string>()]
    const { data, error, execute } = useRequest((i: number) => replies[i].promise)

    const first = execute(0)
    const second = execute(1)
    replies[1].resolve('최신')
    await second
    replies[0].reject(new Error('늦은 실패'))
    await first

    expect(error.value).toBeNull()
    expect(data.value).toBe('최신')
  })

  it.each([
    { keepDataOnError: false, expected: null },
    { keepDataOnError: true, expected: '이전' },
  ])('실패했을 때 keepDataOnError=$keepDataOnError이면 data는 $expected', async ({ keepDataOnError, expected }) => {
    const { data, error, execute } = useRequest(
      async (fail: boolean) => {
        if (fail) throw new Error('실패')
        return '이전'
      },
      { keepDataOnError },
    )

    await execute(false)
    await execute(true)

    expect(data.value).toBe(expected)
    expect(error.value).toBe('실패')
  })
})
