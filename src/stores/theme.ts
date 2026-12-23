import { ref } from 'vue'
import { defineStore } from 'pinia'

const STORAGE_KEY = 'terselog-theme'
export type ThemeMode = 'light' | 'dark'

export const useThemeStore = defineStore('theme', () => {
  const mode = ref<ThemeMode>('dark')

  function apply(next: ThemeMode) {
    mode.value = next
    const root = document.documentElement
    root.classList.toggle('dark', next === 'dark')
    root.setAttribute('data-theme', next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // ignore storage errors
    }
  }

  function initialize() {
    let saved: string | null = null
    try {
      saved = localStorage.getItem(STORAGE_KEY)
    } catch {
      saved = null
    }
    // 저장값이 없으면 시스템 설정과 무관하게 다크가 기본
    apply(saved === 'light' ? 'light' : 'dark')
  }

  function toggle() {
    apply(mode.value === 'dark' ? 'light' : 'dark')
  }

  return { mode, initialize, toggle }
})
