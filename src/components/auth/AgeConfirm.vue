<script setup lang="ts">
import BaseCheckbox from '@/components/base/BaseCheckbox.vue'

// 가입할 때 받는 나이 확인. 기본 slot에는 어떤 정보를 쓰는지 적는다
defineProps<{ error?: string | null }>()

const confirmed = defineModel<boolean>({ required: true })
</script>

<template>
  <div class="flex flex-col gap-2 pt-2">
    <BaseCheckbox v-model="confirmed" :error="error" size="lg">만 14세 이상입니다 (필수)</BaseCheckbox>
    <p class="text-[13px] leading-relaxed text-balance break-keep text-muted"><slot /></p>
  </div>
</template>
