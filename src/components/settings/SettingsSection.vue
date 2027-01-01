<script setup lang="ts">
import AlertBox from '@/components/base/AlertBox.vue'

// 설정 창의 제목·설명·오류가 있는 한 묶음. 같은 항목의 묶음끼리는 선으로 나눈다
defineProps<{ id: string; title: string; error?: string | null; danger?: boolean }>()
</script>

<template>
  <section :aria-labelledby="`${id}-title`" class="border-t border-line py-6 first:border-t-0 first:pt-0 last:pb-0">
    <h3 :id="`${id}-title`" class="text-[15px] font-semibold tracking-tight" :class="danger ? 'text-danger' : 'text-fg'">
      {{ title }}
    </h3>
    <p class="mt-1 mb-[18px] text-[13px] leading-relaxed text-muted"><slot name="description" /></p>

    <AlertBox v-if="error" size="sm" class="mb-4">{{ error }}</AlertBox>

    <slot />
  </section>
</template>
