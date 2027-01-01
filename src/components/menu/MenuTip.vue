<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

// 아이콘만 남은 줄의 이름. 줄에 마우스를 올리거나 초점이 오면 오른쪽에 뜬다. 줄 바로 안에 둔다
defineProps<{ label: string }>()

const anchorRef = ref<HTMLElement | null>(null)
// 스크롤되는 메뉴 밖에서도 잘리지 않게 화면 기준으로 그린다. null이면 숨긴다
const top = ref<number | null>(null)
let row: HTMLElement | null = null

function show() {
  const box = row!.getBoundingClientRect()
  top.value = box.top + box.height / 2
}

function hide() {
  top.value = null
}

onMounted(() => {
  row = anchorRef.value!.parentElement!
  row.addEventListener('mouseenter', show)
  row.addEventListener('focus', show)
  row.addEventListener('mouseleave', hide)
  row.addEventListener('blur', hide)
})
onBeforeUnmount(() => {
  row?.removeEventListener('mouseenter', show)
  row?.removeEventListener('focus', show)
  row?.removeEventListener('mouseleave', hide)
  row?.removeEventListener('blur', hide)
})
</script>

<template>
  <span ref="anchorRef" class="sr-only">{{ label }}</span>
  <span
    v-if="top !== null"
    class="pointer-events-none fixed left-[60px] z-50 -translate-y-1/2 rounded-lg border border-line-strong bg-elevated px-2.5 py-1.5 text-[13px] font-medium whitespace-nowrap text-fg shadow-overlay"
    :style="{ top: `${top}px` }"
    aria-hidden="true"
  >
    {{ label }}
  </span>
</template>
