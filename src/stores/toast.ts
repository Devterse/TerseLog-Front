import { ref } from 'vue'
import { defineStore } from 'pinia'

export type ToastType = 'success' | 'error' | 'info'

export interface ToastItem {
  id: number
  type: ToastType
  message: string
}

export const useToastStore = defineStore('toast', () => {
  const items = ref<ToastItem[]>([])
  let nextId = 1

  function show(message: string, type: ToastType = 'info', durationMs = 3600) {
    const id = nextId++
    items.value.push({ id, type, message })
    window.setTimeout(() => {
      dismiss(id)
    }, durationMs)
  }

  function success(message: string) {
    show(message, 'success')
  }

  function error(message: string) {
    show(message, 'error', 4800)
  }

  function info(message: string) {
    show(message, 'info')
  }

  function dismiss(id: number) {
    items.value = items.value.filter((item) => item.id !== id)
  }

  return {
    items,
    show,
    success,
    error,
    info,
    dismiss,
  }
})
