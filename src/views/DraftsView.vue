<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { Trash2 } from '@lucide/vue'
import { draftApi } from '@/api/draft'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import ErrorState from '@/components/base/ErrorState.vue'
import IconButton from '@/components/base/IconButton.vue'
import LoadingState from '@/components/base/LoadingState.vue'
import { useRequest } from '@/composables/useRequest'
import { useToastStore } from '@/stores/toast'
import type { PostDraftSummaryResponse } from '@/types/api'
import { formatRelativeTime } from '@/utils/date'
import { getErrorMessage } from '@/utils/error'

const toast = useToastStore()

const { data: drafts, loading, error, execute: loadDrafts } = useRequest(
  async () => (await draftApi.getList()).data,
  { fallbackError: '임시저장한 글을 불러오지 못했습니다.' },
)
void loadDrafts()

const deletingId = ref<number | null>(null)

const titleOf = (draft: PostDraftSummaryResponse) => draft.title.trim() || '제목 없음'

async function deleteDraft(draft: PostDraftSummaryResponse) {
  if (!window.confirm(`"${titleOf(draft)}" 임시저장을 삭제할까요? 되돌릴 수 없습니다.`)) return
  deletingId.value = draft.id
  try {
    await draftApi.remove(draft.id)
    toast.success('임시저장한 글을 삭제했습니다.')
  } catch (err) {
    toast.error(getErrorMessage(err, '임시저장한 글을 삭제하지 못했습니다.'))
  } finally {
    deletingId.value = null
  }
  // 실패해도 다시 읽는다. 다른 탭에서 먼저 지웠을 수 있다
  await loadDrafts()
}
</script>

<template>
  <div class="mx-auto max-w-[760px] px-4 pt-10 pb-24 sm:px-6 sm:pt-14">
    <h1 class="text-gradient pb-1 text-[28px] leading-tight font-semibold tracking-[-0.04em]">임시저장 목록</h1>
    <p class="mt-1 mb-6 text-sm text-muted">쓰다 만 글은 나만 볼 수 있습니다. 게시하면 이 목록에서 사라집니다.</p>

    <BaseCard v-if="loading && !drafts" padding="none">
      <LoadingState message="임시저장한 글을 불러오는 중..." padding="lg" />
    </BaseCard>

    <ErrorState v-else-if="error" :message="error" title="임시저장한 글을 불러오지 못했습니다">
      <template #action>
        <BaseButton variant="secondary" size="sm" @click="loadDrafts">다시 시도</BaseButton>
      </template>
    </ErrorState>

    <EmptyState
      v-else-if="drafts && drafts.length === 0"
      title="임시저장한 글이 없습니다"
      message="새 글을 쓰면 자동으로 임시저장됩니다."
    >
      <template #action>
        <BaseButton to="/" size="sm">홈으로</BaseButton>
      </template>
    </EmptyState>

    <BaseCard v-else-if="drafts" padding="none">
      <ul class="p-1.5">
        <li v-for="draft in drafts" :key="draft.id" class="flex items-center gap-1 pr-2.5">
          <RouterLink
            :to="{ name: 'post-create', params: { boardId: draft.boardId ?? undefined }, query: { draft: draft.id } }"
            class="flex min-w-0 flex-1 flex-col gap-1.5 rounded-[11px] p-4 transition-colors outline-none hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-accent"
          >
            <span
              class="text-base leading-snug font-medium tracking-tight wrap-anywhere"
              :class="draft.title.trim() ? 'text-fg' : 'text-muted'"
            >
              {{ titleOf(draft) }}
            </span>
            <span v-if="draft.preview" class="truncate text-[13px] text-muted">{{ draft.preview }}</span>
            <span class="truncate font-mono text-xs text-subtle">
              {{ draft.boardName ?? '게시판 미정' }} ·
              <time :datetime="draft.updateAt">{{ formatRelativeTime(draft.updateAt) }}</time>
            </span>
          </RouterLink>
          <IconButton
            :label="`${titleOf(draft)} 삭제`"
            tone="danger"
            :disabled="deletingId !== null"
            @click="deleteDraft(draft)"
          >
            <Trash2 :size="15" />
          </IconButton>
        </li>
      </ul>
    </BaseCard>
  </div>
</template>
