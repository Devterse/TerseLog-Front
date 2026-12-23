<script setup lang="ts">
import { ref } from 'vue'
import { Bold, Code, Heading2, ImagePlus, Italic, Link as LinkIcon, List, Quote } from 'lucide-vue-next'
import BaseButton from '@/components/base/BaseButton.vue'
import IconButton from '@/components/base/IconButton.vue'
import SegmentedControl from '@/components/base/SegmentedControl.vue'

defineProps<{
  uploading: boolean
  hideViewToggle?: boolean
}>()

const emit = defineEmits<{
  insert: [before: string, after: string, placeholder: string]
  files: [files: FileList]
}>()

const viewMode = defineModel<'split' | 'write' | 'preview'>('viewMode', { required: true })

const fileInputRef = ref<HTMLInputElement | null>(null)

const FORMAT_ACTIONS = [
  { label: '제목 (H2)', icon: Heading2, before: '\n## ', after: '\n', placeholder: '소제목' },
  { label: '굵게', icon: Bold, before: '**', after: '**', placeholder: '강조할 텍스트' },
  { label: '기울임', icon: Italic, before: '*', after: '*', placeholder: '기울임 텍스트' },
  { label: '인용', icon: Quote, before: '\n> ', after: '\n', placeholder: '인용문' },
  { label: '목록', icon: List, before: '\n- ', after: '\n', placeholder: '항목' },
  { label: '코드 블록', icon: Code, before: '\n```\n', after: '\n```\n', placeholder: '// 코드를 입력하세요' },
  { label: '링크', icon: LinkIcon, before: '[', after: '](https://)', placeholder: '링크 텍스트' },
]

// 분할은 모바일에서 숨긴다(좁은 폭에선 위아래로 쌓여 작성과 차이가 거의 없음). 기존 동작 복원.
const VIEW_MODES = [
  { value: 'write', label: '작성' },
  { value: 'split', label: '분할', class: 'hidden md:inline-block' },
  { value: 'preview', label: '미리보기' },
] as const

function onFileSelected(event: Event) {
  const input = event.target as HTMLInputElement
  if (input.files) {
    emit('files', input.files)
    input.value = ''
  }
}
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2.5 sm:px-4">
    <div
      role="toolbar"
      aria-label="서식"
      class="flex max-w-full flex-wrap items-center gap-0.5 rounded-[10px] border border-line bg-surface p-1"
    >
      <IconButton
        v-for="action in FORMAT_ACTIONS"
        :key="action.label"
        size="sm"
        :label="action.label"
        @click="emit('insert', action.before, action.after, action.placeholder)"
      >
        <component :is="action.icon" :size="15" />
      </IconButton>

      <span class="mx-1 h-4 w-px bg-line" aria-hidden="true" />

      <BaseButton
        variant="ghost"
        size="xs"
        :loading="uploading"
        title="이미지 업로드 (JPEG·PNG, 최대 5MB)"
        @click="fileInputRef?.click()"
      >
        <ImagePlus :size="15" aria-hidden="true" />
        <span>{{ uploading ? '업로드 중...' : '이미지' }}</span>
      </BaseButton>
      <input
        ref="fileInputRef"
        type="file"
        accept="image/jpeg,image/png"
        class="sr-only"
        tabindex="-1"
        aria-hidden="true"
        @change="onFileSelected"
      />
    </div>

    <SegmentedControl
      v-if="!hideViewToggle"
      v-model="viewMode"
      :options="VIEW_MODES"
      label="보기 방식"
      variant="boxed"
    />
  </div>
</template>
