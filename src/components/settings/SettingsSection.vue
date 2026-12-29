<script setup lang="ts">
import AlertBox from '@/components/base/AlertBox.vue'
import BaseCard from '@/components/base/BaseCard.vue'

// 설정 화면의 제목·설명·오류가 있는 카드. id는 섹션 메뉴가 이동할 위치다
defineProps<{ id: string; title: string; error: string | null }>()
</script>

<template>
  <BaseCard
    :id="id"
    as="section"
    tabindex="-1"
    :aria-labelledby="`${id}-title`"
    class="scroll-mt-28 outline-none"
  >
    <h2 :id="`${id}-title`" class="text-[15px] font-semibold tracking-tight text-fg">{{ title }}</h2>
    <p class="mt-1 mb-[18px] text-[13px] leading-relaxed text-muted"><slot name="description" /></p>

    <AlertBox v-if="error" size="sm" class="mb-4">{{ error }}</AlertBox>

    <slot />
  </BaseCard>
</template>
