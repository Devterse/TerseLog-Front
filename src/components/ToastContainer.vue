<script setup lang="ts">
import { X } from 'lucide-vue-next'
import { useToastStore } from '@/stores/toast'

const toast = useToastStore()

// 상태를 색으로만 구분하지 않도록 스크린리더용 접두를 붙인다
const PREFIX = { success: '성공:', error: '오류:', info: '알림:' } as const

const DOT = {
  success: 'bg-success',
  error: 'bg-danger',
  info: 'bg-accent shadow-[0_0_10px_var(--color-accent)]',
} as const
</script>

<template>
  <div
    class="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2 sm:right-5 sm:bottom-5"
    aria-live="polite"
  >
    <TransitionGroup
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 translate-y-2 scale-95"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 translate-y-2 scale-95"
    >
      <div
        v-for="item in toast.items"
        :key="item.id"
        class="pointer-events-auto flex items-start gap-3 rounded-xl border border-line-strong bg-elevated px-4 py-3 text-sm shadow-overlay"
      >
        <span class="mt-[7px] size-1.5 shrink-0 rounded-full" :class="DOT[item.type]" aria-hidden="true" />
        <span class="min-w-0 flex-1 leading-snug whitespace-pre-line wrap-anywhere text-fg">
          <span class="sr-only">{{ PREFIX[item.type] }} </span>{{ item.message }}
        </span>
        <button
          type="button"
          class="-mr-1 rounded p-0.5 text-muted transition-colors hover:text-fg cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent"
          aria-label="닫기"
          @click="toast.dismiss(item.id)"
        >
          <X :size="14" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>
