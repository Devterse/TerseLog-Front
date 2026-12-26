<script setup lang="ts">
import { computed } from 'vue'
import AlertBox from '@/components/base/AlertBox.vue'
import { isDraft, legalMarkdown, type LegalDocument } from '@/legal/document'
import { renderSafeMarkdown } from '@/utils/markdown'

const props = defineProps<{ doc: LegalDocument }>()

const TITLE = { privacy: '개인정보 처리방침', terms: '이용약관' } as const

const draft = isDraft()
const body = computed(() => renderSafeMarkdown(legalMarkdown(props.doc)))
</script>

<template>
  <article class="mx-auto max-w-[760px] px-4 pt-10 pb-24 sm:px-6 sm:pt-14">
    <h1 class="text-gradient pb-1 text-[28px] leading-tight font-semibold tracking-[-0.04em]">
      {{ TITLE[doc] }}
    </h1>
    <AlertBox v-if="draft" variant="warning" class="mt-6">
      아직 시행 전인 초안입니다. 운영자 정보와 시행일이 정해지면 확정합니다.
    </AlertBox>
    <div class="prose legal mt-8 max-w-none" v-html="body" />
  </article>
</template>
