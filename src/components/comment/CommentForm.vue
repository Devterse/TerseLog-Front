<script setup lang="ts">
import { computed } from 'vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { COMMENT_FIELD_CLASS, COMMENT_TEXT_CLASS } from '@/components/comment/fieldClass'
import { LIMITS } from '@/utils/validation'

// reply: 답글 입력, edit: 댓글 수정, reply-edit: 답글 수정(작은 모양)
const props = defineProps<{
  variant: 'reply' | 'edit' | 'reply-edit'
  submitting: boolean
  submitLabel: string
  submittingLabel: string
  placeholder?: string
}>()

const emit = defineEmits<{
  submit: []
  cancel: []
}>()

const content = defineModel<string>({ required: true })

const ARIA_LABEL = {
  reply: '답글 쓰기',
  edit: '댓글 수정',
  'reply-edit': '답글 수정',
} as const

const compact = computed(() => props.variant === 'reply-edit')
</script>

<template>
  <div>
    <textarea
      v-model="content"
      :rows="variant === 'edit' ? 3 : 2"
      :maxlength="LIMITS.COMMENT_CONTENT_MAX"
      :aria-label="ARIA_LABEL[variant]"
      :placeholder="placeholder"
      class="block w-full resize-y text-sm leading-relaxed"
      :class="[COMMENT_FIELD_CLASS, COMMENT_TEXT_CLASS, compact ? 'px-3 py-2' : 'px-3.5 py-2.5']"
    />
    <div class="flex items-center justify-end gap-1.5" :class="compact ? 'mt-1.5' : 'mt-2'">
      <BaseButton variant="ghost" size="xs" @click="emit('cancel')">취소</BaseButton>
      <BaseButton size="xs" :disabled="!content.trim()" :loading="submitting" @click="emit('submit')">
        {{ submitting ? submittingLabel : submitLabel }}
      </BaseButton>
    </div>
  </div>
</template>
