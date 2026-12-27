<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { ImageUp } from '@lucide/vue'
import EditorToolbar from '@/components/editor/EditorToolbar.vue'
import UploadedImageList, { type UploadedImage } from '@/components/editor/UploadedImageList.vue'
import { imageApi } from '@/api/image'
import { useToastStore } from '@/stores/toast'
import { getErrorMessage } from '@/utils/error'
import { extractImageFilename, renderSafeMarkdown } from '@/utils/markdown'
import { LIMITS } from '@/utils/validation'

const props = defineProps<{
  modelValue: string
  error?: string | null
  // 보기 모드 토글을 바깥(예: 글쓰기 상단 바)에 둘 때 내부 툴바의 토글을 숨긴다. 그때는 v-model:view-mode로 연결한다.
  hideViewToggle?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const toast = useToastStore()
const textareaRef = ref<HTMLTextAreaElement | null>(null)

// 선택적 v-model:view-mode. 바깥에서 연결하지 않으면 내부 상태(기본 split)로 동작한다.
const viewMode = defineModel<'split' | 'write' | 'preview'>('viewMode', { default: 'split' })
// 선택적 v-model:uploading. 올리는 중인 이미지가 있는지 바깥(저장 버튼)에 알린다
const uploading = defineModel<boolean>('uploading', { default: false })
let pendingUploads = 0
const textareaId = useId()
const dragOver = ref(false)
const uploadedImages = ref<UploadedImage[]>([])

const contentLength = computed(() => props.modelValue.length)
const isOverLimit = computed(() => contentLength.value > LIMITS.POST_CONTENT_MAX)
const renderedHtml = computed(() => renderSafeMarkdown(props.modelValue))

function updateValue(next: string) {
  emit('update:modelValue', next)
}

function insertAtCursor(before: string, after = '', placeholder = '') {
  const el = textareaRef.value
  if (!el) {
    updateValue(props.modelValue + before + placeholder + after)
    return
  }

  const start = el.selectionStart
  const end = el.selectionEnd
  const selected = props.modelValue.slice(start, end) || placeholder
  const next =
    props.modelValue.slice(0, start) + before + selected + after + props.modelValue.slice(end)
  updateValue(next)

  requestAnimationFrame(() => {
    el.focus()
    const cursorStart = start + before.length
    const cursorEnd = cursorStart + selected.length
    el.setSelectionRange(cursorStart, cursorEnd)
  })
}

async function handleFiles(files: FileList | File[]) {
  const list = Array.from(files)
  if (!list.length) return

  // 올리는 동안 다른 이미지를 또 끌어 놓을 수 있다. 모두 끝나야 uploading이 풀린다
  pendingUploads++
  uploading.value = true
  try {
    await uploadAll(list)
  } finally {
    pendingUploads--
    uploading.value = pendingUploads > 0
  }
}

async function uploadAll(files: File[]) {
  for (const file of files) {
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      toast.error('JPEG 또는 PNG 이미지만 업로드할 수 있습니다.')
      continue
    }
    if (file.size > LIMITS.IMAGE_MAX_BYTES) {
      toast.error('이미지는 최대 5MB까지 업로드할 수 있습니다.')
      continue
    }

    try {
      const res = await imageApi.upload(file)
      const url = res.data.url
      const filename = extractImageFilename(url)
      uploadedImages.value.unshift({ url, filename })
      insertAtCursor(`\n![이미지](${url})\n`)
      toast.success('이미지가 업로드되어 본문에 삽입되었습니다.')
    } catch (err) {
      toast.error(getErrorMessage(err, '이미지 업로드에 실패했습니다.'))
    }
  }
}

function onDrop(event: DragEvent) {
  dragOver.value = false
  if (event.dataTransfer?.files?.length) {
    handleFiles(event.dataTransfer.files)
  }
}

function onPaste(event: ClipboardEvent) {
  const items = event.clipboardData?.items
  if (!items) return
  const imageFiles: File[] = []
  for (const item of Array.from(items)) {
    if (item.kind === 'file' && item.type.startsWith('image/')) {
      const file = item.getAsFile()
      if (file) imageFiles.push(file)
    }
  }
  if (imageFiles.length > 0) {
    event.preventDefault()
    handleFiles(imageFiles)
  }
}

// 서버 삭제가 성공한 뒤에만 본문에서 이미지 링크를 지운다(실패 시 본문 유지)
async function deleteUploadedImage(img: UploadedImage) {
  if (!img.filename) return
  try {
    await imageApi.remove(img.filename)
  } catch (err) {
    toast.error(getErrorMessage(err, '이미지를 삭제하지 못했습니다.'))
    return
  }
  if (props.modelValue.includes(img.url)) {
    const escapedUrl = img.url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const cleaned = props.modelValue
      .replace(new RegExp(`!\\[[^\\]]*\\]\\(${escapedUrl}\\)`, 'g'), '')
      .replace(/\n{3,}/g, '\n\n')
    updateValue(cleaned)
  }
  uploadedImages.value = uploadedImages.value.filter((item) => item.url !== img.url)
  toast.success('이미지를 삭제했습니다.')
}
</script>

<template>
  <div
    class="overflow-hidden rounded-2xl border transition-[border-color,box-shadow]"
    :class="
      dragOver
        ? 'border-accent/55 ring-3 ring-accent/15'
        : error
          ? 'border-danger'
          : 'border-line'
    "
  >
    <EditorToolbar
      v-model:view-mode="viewMode"
      :uploading="uploading"
      :hide-view-toggle="hideViewToggle"
      @insert="insertAtCursor"
      @files="handleFiles"
    />

    <div
      class="grid"
      :class="viewMode === 'split' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'"
      @dragover.prevent="dragOver = true"
      @dragleave.prevent="dragOver = false"
      @drop.prevent="onDrop"
    >
      <section
        v-show="viewMode !== 'preview'"
        aria-label="작성"
        class="flex min-w-0 flex-col gap-4 p-5 sm:p-6"
        :class="viewMode === 'split' ? 'border-b border-line md:border-r md:border-b-0' : ''"
      >
        <label :for="textareaId" class="sr-only">본문 (Markdown)</label>
        <textarea
          :id="textareaId"
          ref="textareaRef"
          :value="modelValue"
          class="block min-h-[340px] w-full flex-1 resize-y bg-transparent font-mono text-sm leading-[1.85] text-fg-2 placeholder:text-subtle outline-none md:min-h-[440px]"
          placeholder="마크다운으로 내용을 작성하세요."
          :aria-invalid="error ? true : undefined"
          @input="updateValue(($event.target as HTMLTextAreaElement).value)"
          @paste="onPaste"
        />
        <div
          class="flex items-center gap-2.5 rounded-[10px] border border-dashed px-3.5 py-3 text-[13px] transition-colors"
          :class="dragOver ? 'border-accent/55 bg-accent/8 text-accent' : 'border-line-strong text-subtle'"
        >
          <ImageUp :size="16" class="shrink-0" aria-hidden="true" />
          <span>이미지를 끌어 놓거나 붙여넣기(Ctrl/Cmd+V) · JPEG·PNG 5MB까지</span>
        </div>
      </section>

      <section
        v-show="viewMode !== 'write'"
        aria-label="미리보기"
        class="min-w-0 max-h-[720px] overflow-y-auto bg-surface p-5 thin-scroll sm:p-8"
      >
        <span class="font-mono text-[11px] tracking-[0.08em] text-subtle" aria-hidden="true">PREVIEW</span>
        <div v-if="modelValue.trim()" class="prose mt-4 max-w-none" v-html="renderedHtml" />
        <p v-else class="mt-4 text-sm text-subtle">여기에 마크다운 미리보기가 실시간으로 표시됩니다.</p>
      </section>
    </div>

    <UploadedImageList
      v-if="uploadedImages.length > 0"
      :images="uploadedImages"
      @insert="(url) => insertAtCursor(`\n![이미지](${url})\n`)"
      @remove="deleteUploadedImage"
    />

    <div class="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5 text-xs text-subtle">
      <span class="min-w-0">마크다운 지원 · 원시 HTML 태그는 보안을 위해 텍스트로 표시됩니다.</span>
      <span class="shrink-0 font-mono tabular-nums" :class="isOverLimit ? 'text-danger' : ''">
        {{ contentLength.toLocaleString() }} / {{ LIMITS.POST_CONTENT_MAX.toLocaleString() }}
      </span>
    </div>
  </div>
  <p v-if="error" class="mt-1.5 text-xs font-medium text-danger">{{ error }}</p>
</template>
