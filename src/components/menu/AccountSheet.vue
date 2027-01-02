<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import BaseAvatar from '@/components/base/BaseAvatar.vue'
import IconButton from '@/components/base/IconButton.vue'
import BrandPicker from '@/components/menu/BrandPicker.vue'
import { useAccountMenu } from '@/composables/useAccountMenu'
import { useAuthStore } from '@/stores/auth'

// 휴대폰 메뉴 창에서 맨 아래 사용자를 누르면 같은 창에 나오는 내 메뉴
const emit = defineEmits<{ back: []; close: [] }>()
const auth = useAuthStore()
const { groups } = useAccountMenu()
const titleRef = ref<HTMLElement | null>(null)

async function pick(row: (typeof groups.value)[number][number]) {
  if (!row.stay) {
    emit('close')
    // 이 창이 닫히며 초점을 돌려놓은 뒤에 설정 창을 연다
    await nextTick()
  }
  row.action?.()
}

// 방금 누른 사용자 줄이 사라지므로 초점을 창 안에 남긴다
onMounted(() => titleRef.value?.focus())
</script>

<template>
  <div v-if="auth.user">
    <header class="mb-4 flex items-center gap-1">
      <IconButton label="메뉴로 돌아가기" size="xl" class="-ml-3" @click="emit('back')">
        <ChevronLeft :size="21" aria-hidden="true" />
      </IconButton>
      <h2 ref="titleRef" tabindex="-1" class="text-[22px] font-bold tracking-[-0.02em] text-fg outline-none">내 메뉴</h2>
    </header>
    <div class="flex items-center gap-3.5 rounded-3xl bg-surface-2 px-5 py-4">
      <BaseAvatar :name="auth.user.nickname" size="xl" />
      <div class="min-w-0">
        <p class="truncate text-[17px] font-semibold text-fg">{{ auth.user.nickname }}</p>
        <p class="truncate text-sm text-muted">{{ auth.user.email }}</p>
      </div>
    </div>
    <ul v-for="(rows, index) in groups" :key="index" class="mt-3.5 overflow-hidden rounded-3xl bg-surface-2">
      <li v-for="(row, i) in rows" :key="row.label">
        <component
          :is="row.to ? RouterLink : 'button'"
          :to="row.to"
          :type="row.to ? undefined : 'button'"
          class="flex w-full cursor-pointer items-center gap-4 pl-5 text-left text-base outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset"
          :class="row.danger ? 'text-danger' : 'text-fg'"
          @click="pick(row)"
        >
          <component :is="row.icon" :size="22" :stroke-width="1.75" class="shrink-0" aria-hidden="true" />
          <span class="flex min-h-[54px] flex-1 items-center gap-2 pr-4" :class="i > 0 && 'border-t border-line-strong'">
            <span class="flex-1">{{ row.label }}</span>
            <span v-if="row.note" class="text-sm text-muted">{{ row.note }}</span>
            <ChevronRight v-if="!row.stay && !row.danger" :size="18" class="text-muted" aria-hidden="true" />
          </span>
        </component>
        <BrandPicker v-if="row.brand" large />
      </li>
    </ul>
  </div>
</template>
