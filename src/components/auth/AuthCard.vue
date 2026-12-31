<script setup lang="ts">
import { Check } from '@lucide/vue'
import BaseCard from '@/components/base/BaseCard.vue'

// 로그인·가입처럼 메뉴가 없는 화면의 둥근 카드. 위에서부터 로고, 제목, 설명(#description), 내용.
// done: 끝났음을 알리는 화면. 로고 대신 체크 표시를 둔다
defineProps<{ title: string; done?: boolean }>()
defineSlots<{ default(): unknown; description?(): unknown }>()
</script>

<template>
  <div class="flex min-h-[calc(100dvh-140px)] items-center justify-center px-4 py-7 sm:py-12">
    <BaseCard
      as="section"
      padding="none"
      aria-labelledby="auth-title"
      class="flex w-full max-w-[440px] flex-col gap-7 px-5 pt-8 pb-7 sm:px-10 sm:pt-11 sm:pb-9"
    >
      <div class="flex flex-col items-center gap-[18px] text-center">
        <span
          v-if="done"
          class="inline-flex size-12 items-center justify-center rounded-[12px] border border-success/30 bg-success/10 text-success shadow-[0_0_40px_color-mix(in_oklab,var(--color-success)_25%,transparent)]"
          aria-hidden="true"
        >
          <Check :size="22" />
        </span>
        <img
          v-else
          src="/favicon.svg"
          alt=""
          width="48"
          height="48"
          class="rounded-[12px] shadow-[0_0_40px_color-mix(in_oklab,var(--color-accent)_25%,transparent)]"
        />
        <div class="w-full break-keep wrap-anywhere">
          <h1 id="auth-title" class="title-auth">{{ title }}</h1>
          <div v-if="$slots.description" class="mt-2 text-sm leading-relaxed text-muted">
            <slot name="description" />
          </div>
        </div>
      </div>
      <slot />
    </BaseCard>
  </div>
</template>
