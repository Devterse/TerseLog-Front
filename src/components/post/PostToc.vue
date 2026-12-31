<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { ChevronDown } from '@lucide/vue'
import { useScrollSpy } from '@/composables/useScrollSpy'
import type { Heading } from '@/utils/markdown'

// 글 목차. 넓은 화면은 글 오른쪽에 붙어 따라오고, 좁은 화면은 본문 위에서 접었다 편다.
// 제목 목록이 바뀌면 부르는 쪽이 key를 바꿔 새로 만든다(useScrollSpy는 처음 받은 id만 본다)
const props = defineProps<{ headings: Heading[] }>()

const { activeId, goTo, start } = useScrollSpy(
  props.headings.map((h) => h.id),
  { headings: true },
)
onMounted(start)

const topLevel = computed(() => Math.min(...props.headings.map((h) => h.level)))
const INDENTS = ['', 'pl-3.5', 'pl-7']
const indentOf = (heading: Heading) => INDENTS[heading.level - topLevel.value]

const open = ref(false)

// 접으면 본문이 위로 당겨지므로 접힌 뒤의 자리로 이동한다
async function goFromFold(id: string) {
  open.value = false
  await nextTick()
  goTo(id)
}
</script>

<template>
  <nav aria-label="목차" class="absolute top-0 left-full ml-14 hidden h-full w-[210px] xl:block">
    <div class="sticky top-28 max-h-[calc(100vh-9rem)] overflow-y-auto text-[13px] leading-snug thin-scroll">
      <p class="mb-3 text-xs text-subtle">목차</p>
      <ul class="flex flex-col gap-2.5">
        <li v-for="heading in headings" :key="heading.id" :class="indentOf(heading)">
          <button
            type="button"
            class="cursor-pointer rounded-sm text-left transition-colors outline-none wrap-anywhere focus-visible:ring-2 focus-visible:ring-accent"
            :class="activeId === heading.id ? 'font-semibold text-fg' : 'text-muted hover:text-fg'"
            :aria-current="activeId === heading.id ? 'location' : undefined"
            @click="goTo(heading.id)"
          >
            {{ heading.text }}
          </button>
        </li>
      </ul>
    </div>
  </nav>

  <nav aria-label="목차" class="mb-10 rounded-xl border border-line bg-surface xl:hidden">
    <button
      type="button"
      class="flex w-full cursor-pointer items-center justify-between rounded-xl px-4 py-3 text-sm font-medium text-fg outline-none focus-visible:ring-2 focus-visible:ring-accent"
      :aria-expanded="open"
      @click="open = !open"
    >
      목차
      <ChevronDown :size="16" class="text-muted transition-transform" :class="open ? 'rotate-180' : ''" aria-hidden="true" />
    </button>
    <ul v-if="open" class="flex flex-col px-4 pb-3 text-sm">
      <li v-for="heading in headings" :key="heading.id" :class="indentOf(heading)">
        <button
          type="button"
          class="w-full cursor-pointer rounded-sm py-1.5 text-left text-muted transition-colors outline-none wrap-anywhere hover:text-fg focus-visible:ring-2 focus-visible:ring-accent"
          @click="goFromFold(heading.id)"
        >
          {{ heading.text }}
        </button>
      </li>
    </ul>
  </nav>
</template>
