<script lang="ts">
export interface UploadedImage {
  url: string
  filename: string | null
}
</script>

<script setup lang="ts">
import { Trash2 } from 'lucide-vue-next'
import BaseButton from '@/components/base/BaseButton.vue'
import IconButton from '@/components/base/IconButton.vue'
import { resolveImageUrl } from '@/utils/markdown'

defineProps<{
  images: UploadedImage[]
}>()

const emit = defineEmits<{
  insert: [url: string]
  remove: [image: UploadedImage]
}>()
</script>

<template>
  <div class="border-t border-line px-4 py-3">
    <div class="mb-2 font-mono text-[11px] tracking-[0.08em] text-subtle">업로드한 이미지 · JPEG/PNG</div>
    <ul class="flex flex-wrap gap-2">
      <li
        v-for="img in images"
        :key="img.url"
        class="flex items-center gap-1.5 rounded-xl border border-line bg-surface py-1.5 pr-1.5 pl-1.5"
      >
        <img :src="resolveImageUrl(img.url)" alt="업로드 이미지" class="size-9 rounded-lg border border-line object-cover" />
        <BaseButton variant="ghost" size="xs" @click="emit('insert', img.url)">삽입</BaseButton>
        <IconButton v-if="img.filename" size="sm" tone="danger" label="서버에서 삭제" @click="emit('remove', img)">
          <Trash2 :size="13" />
        </IconButton>
      </li>
    </ul>
  </div>
</template>
