<script setup lang="ts">
import { Search, X } from '@lucide/vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import IconButton from '@/components/base/IconButton.vue'
import SegmentedControl from '@/components/base/SegmentedControl.vue'
import type { PostSearchType, PostSortType } from '@/types/api'
import { LIMITS } from '@/utils/validation'

defineProps<{ sortType: PostSortType }>()
const emit = defineEmits<{ search: []; clear: []; sort: [sortType: PostSortType] }>()

const searchType = defineModel<'' | PostSearchType>('searchType', { required: true })
const keyword = defineModel<string>('keyword', { required: true })

const SORT_OPTIONS: readonly { value: PostSortType; label: string }[] = [
  { value: 'RECENT', label: '최신' },
  { value: 'COMMENT', label: '댓글 많은' },
  { value: 'HITS', label: '많이 본' },
]
</script>

<template>
  <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
    <SegmentedControl
      :model-value="sortType"
      :options="SORT_OPTIONS"
      label="정렬 기준"
      @update:model-value="(s) => emit('sort', s)"
    />

    <!-- 텍스트 입력이 하나라 Enter로 제출된다 -->
    <form
      role="search"
      class="flex h-[38px] w-full items-center gap-2 rounded-full border border-line bg-surface pr-2 pl-3.5 transition-[border-color,box-shadow] focus-within:border-accent/55 focus-within:ring-3 focus-within:ring-accent/15 sm:w-[290px]"
      @submit.prevent="emit('search')"
    >
      <BaseSelect v-model="searchType" label="검색 대상" variant="bare" class="shrink-0">
        <option value="">제목+내용</option>
        <option value="TITLE">제목</option>
        <option value="CONTENT">내용</option>
      </BaseSelect>
      <span class="h-4 w-px shrink-0 bg-line" aria-hidden="true" />
      <Search :size="14" class="shrink-0 text-muted" aria-hidden="true" />
      <input
        v-model="keyword"
        type="text"
        aria-label="검색어"
        :maxlength="LIMITS.SEARCH_KEYWORD_MAX"
        placeholder="검색"
        class="h-full min-w-0 flex-1 bg-transparent text-[13px] text-fg outline-none placeholder:text-subtle"
      />
      <IconButton v-if="keyword" label="검색어 지우기" size="sm" class="-mr-1" @click="emit('clear')">
        <X :size="14" />
      </IconButton>
    </form>
  </div>
</template>
