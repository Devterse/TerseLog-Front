<script setup lang="ts">
import { RouterLink } from 'vue-router'
import BaseCheckbox from '@/components/base/BaseCheckbox.vue'

// 가입할 때 받는 필수 동의. 기본 slot에는 어떤 정보를 쓰는지 적는다
defineProps<{ termsError?: string | null; ageError?: string | null }>()

const termsAgreed = defineModel<boolean>('termsAgreed', { required: true })
const ageConfirmed = defineModel<boolean>('ageConfirmed', { required: true })

const LINK_CLASS =
  'rounded-sm font-medium text-fg underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-accent'
</script>

<template>
  <div class="flex flex-col gap-2 border-t border-line pt-3.5">
    <!-- 문서는 새 탭으로 연다. 같은 탭에서 열면 입력한 내용이 사라진다 -->
    <BaseCheckbox v-model="termsAgreed" :error="termsError">
      <RouterLink to="/terms" target="_blank" :class="LINK_CLASS">이용약관</RouterLink>에 동의합니다 (필수)
    </BaseCheckbox>
    <BaseCheckbox v-model="ageConfirmed" :error="ageError">만 14세 이상입니다 (필수)</BaseCheckbox>
    <p class="mt-1 text-xs leading-relaxed text-muted">
      <slot /> 자세한 내용은
      <RouterLink to="/privacy" target="_blank" :class="LINK_CLASS">개인정보 처리방침</RouterLink>에 있습니다.
    </p>
  </div>
</template>
