import { onUnmounted, ref } from 'vue'
import { imageApi } from '@/api/image'
import { useAuthStore } from '@/stores/auth'
import { ownImageName } from '@/utils/markdown'

/**
 * <img>로 열리지 않은 우리 서버 이미지를 토큰을 붙여 다시 받는다.
 * 공개된 이미지는 <img>가 그대로 열고 브라우저가 캐시하므로, 실패했을 때만 loadPrivate을 부른다.
 */
export function usePrivateImages() {
  const auth = useAuthStore()
  // 저장 이름 → blob 주소
  const images = ref<ReadonlyMap<string, string>>(new Map())
  // 이미 받아 본 이미지. 없는 이미지를 글자를 칠 때마다 다시 요청하지 않는다
  const requested = new Set<string>()
  let disposed = false

  async function loadPrivate(src: string) {
    const name = ownImageName(src)
    if (!name || !auth.isAuthenticated || requested.has(name)) return
    requested.add(name)
    try {
      const blob = await imageApi.getFile(name)
      if (!disposed) images.value = new Map(images.value).set(name, URL.createObjectURL(blob))
    } catch {
      // 볼 수 없거나 지워진 이미지. 깨진 이미지 표시를 그대로 둔다
    }
  }

  onUnmounted(() => {
    disposed = true
    images.value.forEach((url) => URL.revokeObjectURL(url))
  })

  return { images, loadPrivate }
}
