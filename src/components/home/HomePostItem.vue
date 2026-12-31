<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { Lock } from '@lucide/vue'
import BoardIcon from '@/components/board/BoardIcon.vue'
import KeywordText from '@/components/home/KeywordText.vue'
import type { PostSummaryResponse } from '@/types/api'
import { formatRelativeTime } from '@/utils/date'

// keyword가 있으면 검색 결과: 본문 앞부분도 한 줄 보여주고 찾은 말을 표시한다
const props = defineProps<{ post: PostSummaryResponse; keyword: string }>()

const isPrivate = computed(() => props.post.visibility === 'PRIVATE')
const time = computed(() => formatRelativeTime(props.post.createAt))
</script>

<template>
  <li>
    <RouterLink
      :to="{ name: 'post-detail', params: { postId: post.id } }"
      class="flex gap-4 rounded-2xl px-3 py-3.5 transition-colors outline-none hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-accent sm:px-5"
      :class="keyword ? 'items-start' : 'items-center'"
    >
      <span class="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-surface-2 text-fg-2">
        <BoardIcon :icon="post.board.icon" :size="20" />
      </span>
      <span class="flex min-w-0 flex-1 flex-col gap-1">
        <span class="text-base leading-snug font-semibold tracking-tight break-keep wrap-anywhere text-fg sm:text-[17px]">
          <KeywordText :text="post.title" :keyword="keyword" />
          <Lock v-if="isPrivate" :size="14" class="ml-1 inline text-accent" aria-hidden="true" />
        </span>
        <span v-if="keyword && post.preview" class="truncate text-sm text-fg-2">
          <KeywordText :text="post.preview" :keyword="keyword" />
        </span>
        <!-- 좁은 화면은 자리가 모자라 작성자 대신 시각을 둔다 -->
        <span class="truncate text-[13.5px] text-muted">
          <template v-if="isPrivate">나만 보기 · </template>{{ post.board.name }} ·
          <span class="sm:hidden">{{ time }}</span
          ><span class="hidden sm:inline">{{ post.user.nickname }}</span> · 댓글 {{ post.commentCnt.toLocaleString() }}
        </span>
      </span>
      <time :datetime="post.createAt" class="hidden shrink-0 text-[13.5px] whitespace-nowrap text-muted sm:block">
        {{ time }}
      </time>
    </RouterLink>
  </li>
</template>
