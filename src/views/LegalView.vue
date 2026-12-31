<script setup lang="ts">
import MarkdownBody from '@/components/MarkdownBody.vue'
import AlertBox from '@/components/base/AlertBox.vue'
import { isDraft, legalMarkdown, type LegalDocument } from '@/legal/document'

defineProps<{ doc: LegalDocument }>()

const TITLE = { privacy: '개인정보 처리방침', terms: '이용약관' } as const

const draft = isDraft()
</script>

<template>
  <article class="mx-auto max-w-[760px] px-4 pt-10 pb-24 sm:px-6 sm:pt-14">
    <h1 class="text-gradient pb-1 text-[28px] leading-tight font-semibold tracking-[-0.04em]">
      {{ TITLE[doc] }}
    </h1>
    <AlertBox v-if="draft" variant="warning" class="mt-6">
      아직 시행 전인 초안입니다. 운영자 정보와 시행일이 정해지면 확정합니다.
    </AlertBox>
    <MarkdownBody :source="legalMarkdown(doc)" class="legal mt-8" />
  </article>
</template>
