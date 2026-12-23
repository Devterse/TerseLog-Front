<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { Lock } from 'lucide-vue-next'
import BaseBadge from '@/components/base/BaseBadge.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import type { BoardResponse, PostSummaryResponse } from '@/types/api'

// totalElements: 글 목록을 불러오기 전이면 null(숨김)
// latestPost: 이 게시판의 최신 글(최신순 1페이지·검색 없음 결과의 첫 글). 모르면 null(알림 배지 숨김)
defineProps<{
  board: BoardResponse
  totalElements: number | null
  canWrite: boolean
  latestPost: PostSummaryResponse | null
}>()
</script>

<template>
  <section
    class="mx-auto flex max-w-[1080px] flex-col items-center gap-7 px-4 pt-20 pb-14 text-center sm:px-6 sm:pt-28 sm:pb-20"
  >
    <RouterLink
      v-if="latestPost"
      :to="{ name: 'post-detail', params: { postId: latestPost.id } }"
      class="group max-w-full rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <BaseBadge size="md" dot-variant="accent" class="max-w-full transition-colors group-hover:bg-surface-2">
        <span class="min-w-0 max-w-[15rem] truncate sm:max-w-md">최근 글 — {{ latestPost.title }}</span>
        <span class="text-muted" aria-hidden="true">→</span>
      </BaseBadge>
    </RouterLink>

    <h1
      class="text-gradient max-w-full pb-1 text-[clamp(40px,6vw,72px)] leading-[1.08] font-semibold tracking-[-0.05em] break-words"
    >
      {{ board.name }}
    </h1>

    <div class="flex flex-col items-center gap-3">
      <p v-if="board.description" class="max-w-[480px] text-[17px] leading-relaxed text-muted sm:text-lg">
        {{ board.description }}
      </p>
      <p
        v-if="totalElements != null || board.writePermission === 'ADMIN'"
        class="flex flex-wrap items-center justify-center gap-x-2 font-mono text-xs text-subtle"
      >
        <span v-if="totalElements != null">총 {{ totalElements.toLocaleString() }}개의 글</span>
        <span v-if="totalElements != null && board.writePermission === 'ADMIN'" aria-hidden="true">·</span>
        <span v-if="board.writePermission === 'ADMIN'" class="inline-flex items-center gap-1">
          <Lock :size="11" aria-hidden="true" /> 관리자 전용 작성
        </span>
      </p>
    </div>

    <div v-if="latestPost || canWrite" class="flex flex-wrap justify-center gap-2.5">
      <BaseButton
        v-if="latestPost"
        :to="{ name: 'post-detail', params: { postId: latestPost.id } }"
        size="lg"
      >
        최근 글 읽기
      </BaseButton>
      <BaseButton
        v-if="canWrite"
        :to="{ name: 'post-create', params: { boardId: board.id } }"
        :variant="latestPost ? 'secondary' : 'primary'"
        size="lg"
      >
        새 글 쓰기
      </BaseButton>
    </div>
  </section>
</template>
