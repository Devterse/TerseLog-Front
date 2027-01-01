import { ref } from 'vue'
import { defineStore } from 'pinia'

type SettingsSectionId = 'account' | 'password' | 'alert' | 'leave'

// 보던 화면 위에 뜨는 설정 창(SettingsDialog)
export const useSettingsStore = defineStore('settings', () => {
  const isOpen = ref(false)
  // null이면 아직 고르지 않은 것. 넓은 화면은 첫 항목을, 휴대폰은 항목 목록을 보여준다
  const section = ref<SettingsSectionId | null>(null)

  function open(target: SettingsSectionId | null = null) {
    section.value = target
    isOpen.value = true
  }

  function close() {
    isOpen.value = false
  }

  return { isOpen, section, open, close }
})
