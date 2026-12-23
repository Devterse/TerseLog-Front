import { computed, reactive, ref } from 'vue'
import { ApiError, getErrorMessage } from '@/utils/error'

// submit은 시작할 때 오류를 비우지 않는다. 호출부가 clearErrors() → 클라이언트 검증 → submit() 순서로 부른다.
export function useSubmit<A extends unknown[], R>(
  action: (...args: A) => Promise<R>,
  options: { fallbackError?: string } = {},
) {
  const submitting = ref(false)
  const error = ref<string | null>(null)
  const fieldErrors = reactive<Record<string, string>>({})
  const hasFieldErrors = computed(() => Object.keys(fieldErrors).length > 0)

  function setFieldError(field: string, msg: string) {
    fieldErrors[field] = msg
  }

  function clearErrors() {
    error.value = null
    for (const key of Object.keys(fieldErrors)) delete fieldErrors[key]
  }

  // 진행 중이면 무시한다(이중 제출 방지). 실패하면 error·fieldErrors를 채우고 undefined를 돌려준다
  async function submit(...args: A): Promise<R | undefined> {
    if (submitting.value) return undefined
    submitting.value = true
    try {
      return await action(...args)
    } catch (err) {
      error.value = getErrorMessage(err, options.fallbackError ?? '요청을 처리하지 못했습니다.')
      if (err instanceof ApiError) Object.assign(fieldErrors, err.fieldErrors)
      return undefined
    } finally {
      submitting.value = false
    }
  }

  return { submitting, error, fieldErrors, hasFieldErrors, submit, setFieldError, clearErrors }
}
