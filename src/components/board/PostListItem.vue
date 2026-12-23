<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { PostSummaryResponse } from '@/types/api'
import { formatRelativeTime } from '@/utils/date'

defineProps<{ post: PostSummaryResponse }>()
</script>

<template>
  <li>
    <RouterLink
      :to="{ name: 'post-detail', params: { postId: post.id } }"
      class="flex items-center gap-4 rounded-[11px] p-4 transition-colors outline-none hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-accent"
    >
      <span class="flex min-w-0 flex-1 flex-col gap-1.5">
        <span class="text-base leading-snug font-medium tracking-tight break-words text-fg">
          {{ post.title }}
        </span>
        <span class="truncate font-mono text-xs text-muted">
          {{ post.user.nickname }} · 댓글 {{ post.commentCnt.toLocaleString() }} · 조회
          {{ post.viewCnt.toLocaleString() }}
        </span>
      </span>
      <time :datetime="post.createAt" class="shrink-0 font-mono text-xs whitespace-nowrap text-subtle">
        {{ formatRelativeTime(post.createAt) }}
      </time>
    </RouterLink>
  </li>
</template>
