import { ref, type Ref } from 'vue'
import { getErrorMessage } from '@/utils/error'
import { latestCall } from '@/utils/latestCall'

// 화면 단위 조회 상태(loading / error / data). 마지막 execute 호출의 결과만 반영한다.
// keepDataOnError: true면 실패해도 이전 data를 비우지 않는다(기본 false = 실패 시 null)
export function useRequest<T, A extends unknown[] = []>(
  fetcher: (...args: A) => Promise<T>,
  options: { fallbackError?: string; initialData?: T | null; keepDataOnError?: boolean } = {},
) {
  const data = ref<T | null>(options.initialData ?? null) as Ref<T | null>
  const loading = ref(false)
  const error = ref<string | null>(null)
  const nextCall = latestCall()

  // 늦게 도착한 이전 호출의 응답은 무시하고 null을 돌려준다
  async function execute(...args: A): Promise<T | null> {
    const isLatest = nextCall()
    loading.value = true
    error.value = null
    try {
      const result = await fetcher(...args)
      if (!isLatest()) return null
      data.value = result
      return result
    } catch (err) {
      if (!isLatest()) return null
      if (!options.keepDataOnError) data.value = null
      error.value = getErrorMessage(err, options.fallbackError ?? '요청을 처리하지 못했습니다.')
      return null
    } finally {
      if (isLatest()) loading.value = false
    }
  }

  return { data, loading, error, execute }
}
