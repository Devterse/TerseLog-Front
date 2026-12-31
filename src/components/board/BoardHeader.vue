<script setup lang="ts">
import { Lock } from '@lucide/vue'
import BaseButton from '@/components/base/BaseButton.vue'
import type { BoardResponse } from '@/types/api'

defineProps<{ board: BoardResponse; canWrite: boolean }>()
</script>

<template>
  <header class="flex flex-wrap items-end justify-between gap-x-4 gap-y-5 pb-7 sm:pb-8">
    <div class="min-w-0">
      <h1 class="text-[28px] leading-[1.3] font-bold tracking-[-0.03em] text-fg wrap-anywhere sm:text-[34px]">
        {{ board.name }}
      </h1>
      <p v-if="board.description" class="mt-1.5 text-[15px] leading-relaxed text-fg-2 wrap-anywhere sm:text-[17px]">
        {{ board.description }}
      </p>
      <p v-if="board.writePermission === 'ADMIN'" class="mt-2 inline-flex items-center gap-1 text-[13px] text-muted">
        <Lock :size="12" aria-hidden="true" /> 관리자만 글을 쓸 수 있어요
      </p>
    </div>
    <BaseButton v-if="canWrite" :to="{ name: 'post-create', params: { boardId: board.id } }" size="xl">
      글쓰기
    </BaseButton>
  </header>
</template>
