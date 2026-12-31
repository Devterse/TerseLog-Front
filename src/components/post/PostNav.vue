<script setup lang="ts">
import { watch } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowLeft, ArrowRight } from '@lucide/vue'
import { postApi } from '@/api/post'
import { useRequest } from '@/composables/useRequest'

// 같은 게시판의 이전 글·다음 글. 부가 정보라 불러오지 못하면 아무것도 보이지 않는다
const props = defineProps<{ postId: number }>()

const { data: adjacent, execute } = useRequest(async (id: number) => (await postApi.getAdjacent(id)).data)
watch(() => props.postId, (id) => void execute(id), { immediate: true })

const LINK_CLASS =
  'group flex min-w-0 flex-col gap-1.5 rounded-lg py-6 outline-none focus-visible:ring-2 focus-visible:ring-accent'
</script>

<template>
  <nav
    v-if="adjacent && (adjacent.previous || adjacent.next)"
    aria-label="이전 글과 다음 글"
    class="mt-16 grid divide-y divide-line border-y border-line sm:grid-cols-2 sm:gap-8 sm:divide-y-0"
  >
    <RouterLink
      v-if="adjacent.previous"
      :to="{ name: 'post-detail', params: { postId: adjacent.previous.id } }"
      :class="LINK_CLASS"
    >
      <span class="flex items-center gap-1.5 text-xs text-subtle">
        <ArrowLeft :size="13" aria-hidden="true" /> 이전 글
      </span>
      <span class="line-clamp-2 text-[15px] font-medium text-fg-2 transition-colors wrap-anywhere group-hover:text-fg">
        {{ adjacent.previous.title }}
      </span>
    </RouterLink>
    <RouterLink
      v-if="adjacent.next"
      :to="{ name: 'post-detail', params: { postId: adjacent.next.id } }"
      :class="[LINK_CLASS, 'items-end text-right sm:col-start-2']"
    >
      <span class="flex items-center gap-1.5 text-xs text-subtle">
        다음 글 <ArrowRight :size="13" aria-hidden="true" />
      </span>
      <span class="line-clamp-2 text-[15px] font-medium text-fg-2 transition-colors wrap-anywhere group-hover:text-fg">
        {{ adjacent.next.title }}
      </span>
    </RouterLink>
  </nav>
</template>
