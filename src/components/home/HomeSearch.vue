<script setup lang="ts">
import { ArrowRight, Search, X } from '@lucide/vue'
import IconButton from '@/components/base/IconButton.vue'
import { LIMITS } from '@/utils/validation'

// searched: 찾은 글을 보여주는 중. 오른쪽 버튼이 "찾기"에서 "지우기"로 바뀐다
defineProps<{ searched: boolean }>()
const emit = defineEmits<{ search: []; clear: [] }>()
const keyword = defineModel<string>({ required: true })
</script>

<template>
  <!-- 텍스트 입력이 하나라 Enter로 제출된다 -->
  <form
    role="search"
    class="flex h-[60px] items-center gap-3.5 rounded-[26px] border border-line bg-surface pr-2 pl-5 transition-[border-color,box-shadow] focus-within:border-accent/55 focus-within:ring-3 focus-within:ring-accent/15 sm:h-[72px] sm:gap-4 sm:pr-3.5 sm:pl-6"
    @submit.prevent="emit('search')"
  >
    <Search :size="22" class="shrink-0 text-accent" aria-hidden="true" />
    <input
      v-model="keyword"
      type="text"
      enterkeyhint="search"
      aria-label="검색어"
      :maxlength="LIMITS.SEARCH_KEYWORD_MAX"
      placeholder="제목이나 내용으로 찾기"
      class="h-full min-w-0 flex-1 bg-transparent text-base text-fg outline-none placeholder:text-muted sm:text-lg"
    />
    <IconButton v-if="searched" label="검색어 지우기" size="xl" @click="emit('clear')">
      <X :size="20" aria-hidden="true" />
    </IconButton>
    <button
      v-else
      type="submit"
      aria-label="찾기"
      class="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-2xl bg-accent text-on-accent transition-opacity outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
    >
      <ArrowRight :size="19" aria-hidden="true" />
    </button>
  </form>
</template>
