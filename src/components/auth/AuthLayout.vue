<script setup lang="ts">
import { Check } from '@lucide/vue'

// 로그인·가입처럼 메뉴가 없는 화면의 틀. 위에서부터 로고, 제목, 설명(#description), 내용, 맨 아래 링크(#footer).
// variant: login은 로고와 사이트 이름을 크게 두고 입력칸을 아래쪽에, compact는 입력칸이 많은 화면(회원가입)
// done: 끝났음을 알리는 화면. 로고 대신 체크 표시를 둔다
withDefaults(
  defineProps<{ title: string; variant?: 'default' | 'login' | 'compact'; done?: boolean }>(),
  { variant: 'default' },
)
defineSlots<{ default(): unknown; description?(): unknown; footer?(): unknown }>()

const HERO = {
  default: 'mt-[13dvh] mb-10 sm:mt-0',
  login: 'my-auto py-10 sm:my-0 sm:pt-0 sm:pb-12',
  compact: 'mb-7',
} as const
</script>

<template>
  <div class="flex min-h-dvh justify-center px-7 pt-12 pb-8 sm:items-center sm:py-14">
    <section aria-labelledby="auth-title" class="flex w-full max-w-[380px] flex-col">
      <div class="flex flex-col items-center text-center" :class="HERO[variant]">
        <span
          v-if="done"
          class="inline-flex size-[72px] items-center justify-center rounded-full bg-success/10 text-success"
          aria-hidden="true"
        >
          <Check :size="32" />
        </span>
        <img v-else src="/favicon.svg" alt="" :class="variant === 'compact' ? 'size-14' : 'size-[72px]'" />
        <div class="w-full break-keep wrap-anywhere" :class="variant === 'compact' ? 'mt-5' : 'mt-6'">
          <h1
            id="auth-title"
            class="leading-snug font-bold tracking-[-0.03em]"
            :class="variant === 'login' ? 'text-[32px]' : 'text-[26px]'"
          >
            {{ title }}
          </h1>
          <div v-if="$slots.description" class="mt-2 text-[15px] leading-relaxed text-balance text-muted">
            <slot name="description" />
          </div>
        </div>
      </div>
      <slot />
      <div v-if="$slots.footer" class="mt-auto pt-7 sm:mt-0">
        <div class="flex flex-wrap items-center justify-center gap-x-4 border-t border-line pt-2.5 text-[15px] text-muted">
          <slot name="footer" />
        </div>
      </div>
    </section>
  </div>
</template>
