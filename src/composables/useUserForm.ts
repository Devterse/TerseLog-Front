import { reactive, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'

type UserField = 'nickname' | 'username' | 'email'

// auth.user로 채우는 설정 폼의 입력값.
// auth.user가 바뀌면 사용자가 고치지 않은 칸만 새 값으로 채우고, 고친 칸은 그대로 둔다.
// 저장에 성공하면 서버에 보낸 시점의 입력값으로 markSaved()를 부른다. 그 뒤 받은 회원 정보가 칸에 반영된다
// (저장 중에 또 고친 칸은 유지된다)
export function useUserForm<K extends UserField>(keys: readonly K[]) {
  const auth = useAuthStore()
  const empty = () => Object.fromEntries(keys.map((key) => [key, ''])) as Record<UserField, string>

  const fields = reactive(empty())
  // 마지막으로 서버와 맞춘 값. fields와 다르면 사용자가 고친 칸이다
  const synced = empty()

  watch(
    () => auth.user,
    (user) => {
      if (!user) return
      for (const key of keys) {
        if (fields[key] === synced[key]) fields[key] = user[key]
        synced[key] = user[key]
      }
    },
    { immediate: true },
  )

  function markSaved(submitted: Pick<Record<UserField, string>, K>) {
    Object.assign(synced, submitted)
  }

  return { fields: fields as Pick<Record<UserField, string>, K>, markSaved }
}
