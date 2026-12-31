<script setup lang="ts">
import { computed } from 'vue'
import { useToastStore } from '@/stores/toast'
import { renderSafeMarkdown } from '@/utils/markdown'

// 마크다운 본문. v-html은 여기서만 쓰고, 반드시 renderSafeMarkdown의 결과만 넣는다
const props = defineProps<{ source: string }>()

const toast = useToastStore()
const html = computed(() => renderSafeMarkdown(props.source))

const COPIED_MS = 2000

// 복사 버튼은 v-html 안에 있어 Vue가 관리하지 않는다. 바깥에서 클릭을 받아 처리한다
async function handleClick(event: MouseEvent) {
  const button = (event.target as Element).closest<HTMLButtonElement>('.code-copy')
  const code = button?.closest('.code-block')?.querySelector('code')
  if (!button || !code) return
  try {
    await navigator.clipboard.writeText((code.textContent ?? '').replace(/\n$/, ''))
  } catch {
    toast.error('복사하지 못했습니다. 코드를 직접 선택해 복사해 주세요.')
    return
  }
  button.textContent = '복사됨'
  button.dataset.copied = ''
  setTimeout(() => {
    button.textContent = '복사'
    delete button.dataset.copied
  }, COPIED_MS)
}
</script>

<template>
  <div class="prose max-w-none" @click="handleClick" v-html="html" />
</template>
