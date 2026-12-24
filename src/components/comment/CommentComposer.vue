<script setup lang="ts">
import { nextTick, ref, useId, watch } from 'vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { COMMENT_FIELD_CLASS, COMMENT_TEXT_CLASS } from '@/components/comment/fieldClass'
import { LIMITS } from '@/utils/validation'

defineProps<{
  submitting: boolean
}>()

const emit = defineEmits<{
  submit: []
}>()

const content = defineModel<string>({ required: true })

const inputId = useId()
const textareaRef = ref<HTMLTextAreaElement | null>(null)

// 한 줄로 시작해 내용만큼 늘어난다(최대 높이는 class의 max-h, 넘치면 스크롤)
function autoResize() {
  const el = textareaRef.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

// 등록 후 내용이 비워지면 한 줄 높이로 돌아간다
watch(content, () => nextTick(autoResize))
</script>

<template>
  <div class="mb-6">
    <div class="flex items-end gap-2.5 py-1.5 pr-1.5 pl-4" :class="COMMENT_FIELD_CLASS">
      <label :for="inputId" class="sr-only">댓글 쓰기</label>
      <textarea
        :id="inputId"
        ref="textareaRef"
        v-model="content"
        rows="1"
        :maxlength="LIMITS.COMMENT_CONTENT_MAX"
        class="block max-h-40 min-w-0 flex-1 resize-none self-center overflow-y-auto bg-transparent py-1.5 text-[15px] leading-6 thin-scroll"
        :class="COMMENT_TEXT_CLASS"
        placeholder="댓글 남기기…"
        @input="autoResize"
      />
      <BaseButton :disabled="!content.trim()" :loading="submitting" @click="emit('submit')">
        {{ submitting ? '등록 중...' : '등록' }}
      </BaseButton>
    </div>
    <!-- 안내를 placeholder에 넣으면 모바일 폭에서 줄이 넘쳐 잘린다 -->
    <p v-if="content.length > 0" class="mt-1.5 flex justify-between gap-3 text-xs text-subtle">
      <span>일반 텍스트로 표시됩니다.</span>
      <span class="shrink-0 font-mono tabular-nums">
        {{ content.length.toLocaleString() }} / {{ LIMITS.COMMENT_CONTENT_MAX.toLocaleString() }}
      </span>
    </p>
  </div>
</template>
