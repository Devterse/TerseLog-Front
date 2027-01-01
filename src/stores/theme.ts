import { ref } from 'vue'
import { defineStore } from 'pinia'
import { readStored, writeStored } from '@/utils/storage'

// public/theme.js도 같은 이름으로 읽는다(첫 화면이 그려지기 전에 테마 적용). 바꾸면 함께 고친다
const STORAGE_KEY = 'terselog-theme'
type ThemeMode = 'light' | 'dark'

export const useThemeStore = defineStore('theme', () => {
  const mode = ref<ThemeMode>('dark')

  function apply(next: ThemeMode) {
    mode.value = next
    document.documentElement.classList.toggle('dark', next === 'dark')
    writeStored(STORAGE_KEY, next)
  }

  function initialize() {
    // 저장값이 없으면 시스템 설정과 무관하게 다크가 기본
    apply(readStored(STORAGE_KEY) === 'light' ? 'light' : 'dark')
  }

  function toggle() {
    apply(mode.value === 'dark' ? 'light' : 'dark')
  }

  return { mode, initialize, toggle }
})
