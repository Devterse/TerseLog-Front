<script setup lang="ts">
import { computed } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

// compact: 위 여백 없음(카드 하단 등 부모가 여백을 정할 때)
const props = defineProps<{
  page: number
  totalPages: number
  compact?: boolean
}>()

const emit = defineEmits<{
  change: [page: number]
}>()

const visiblePages = computed(() => {
  const total = props.totalPages
  const current = props.page
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }

  const pages: (number | 'ellipsis-left' | 'ellipsis-right')[] = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)

  if (start > 2) pages.push('ellipsis-left')
  for (let i = start; i <= end; i++) pages.push(i)
  if (end < total - 1) pages.push('ellipsis-right')

  pages.push(total)
  return pages
})

function go(target: number) {
  if (target < 1 || target > props.totalPages || target === props.page) return
  emit('change', target)
}
</script>

<template>
  <nav
    v-if="totalPages > 1"
    class="flex items-center justify-center gap-1"
    :class="compact ? '' : 'mt-8'"
    aria-label="페이지 탐색"
  >
    <button
      type="button"
      class="inline-flex h-[30px] items-center gap-1 rounded-[7px] border border-line px-2.5 text-[13px] text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg disabled:cursor-not-allowed disabled:text-subtle disabled:opacity-60 disabled:hover:bg-transparent cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent"
      :disabled="page <= 1"
      aria-label="이전 페이지"
      @click="go(page - 1)"
    >
      <ChevronLeft :size="14" aria-hidden="true" />
      <span class="hidden sm:inline">이전</span>
    </button>

    <div class="flex items-center gap-1 px-1 font-mono text-xs">
      <template v-for="item in visiblePages" :key="String(item)">
        <span v-if="typeof item !== 'number'" class="w-5 text-center text-subtle" aria-hidden="true">…</span>
        <button
          v-else
          type="button"
          class="inline-flex size-7 items-center justify-center rounded-md tabular-nums transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent"
          :class="item === page ? 'bg-surface-2 text-fg' : 'text-muted hover:bg-surface-2 hover:text-fg'"
          :aria-current="item === page ? 'page' : undefined"
          :aria-label="`${item} 페이지`"
          @click="go(item)"
        >
          {{ item }}
        </button>
      </template>
    </div>

    <button
      type="button"
      class="inline-flex h-[30px] items-center gap-1 rounded-[7px] border border-line px-2.5 text-[13px] text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg disabled:cursor-not-allowed disabled:text-subtle disabled:opacity-60 disabled:hover:bg-transparent cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent"
      :disabled="page >= totalPages"
      aria-label="다음 페이지"
      @click="go(page + 1)"
    >
      <span class="hidden sm:inline">다음</span>
      <ChevronRight :size="14" aria-hidden="true" />
    </button>
  </nav>
</template>
