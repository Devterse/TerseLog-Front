<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { ChevronRight } from '@lucide/vue'
import BaseAvatar from '@/components/base/BaseAvatar.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import { useAccountMenu } from '@/composables/useAccountMenu'
import { useAuthStore } from '@/stores/auth'

// 휴대폰 위쪽 줄 왼쪽의 사용자 버튼과, 누르면 아래에서 올라오는 내 메뉴. 로그인했을 때만 그린다
const route = useRoute()
const auth = useAuthStore()
const { groups } = useAccountMenu()
const open = ref(false)

async function pick(row: (typeof groups.value)[number][number]) {
  if (!row.stay) {
    open.value = false
    // 이 창이 닫히며 초점을 돌려놓은 뒤에 설정 창을 연다
    await nextTick()
  }
  row.action?.()
}

watch(() => route.fullPath, () => (open.value = false))
</script>

<template>
  <template v-if="auth.isAuthenticated && auth.user">
    <button
      type="button"
      aria-label="내 메뉴"
      aria-haspopup="dialog"
      :aria-expanded="open"
      class="inline-flex size-11 cursor-pointer items-center justify-center rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-accent"
      @click="open = true"
    >
      <BaseAvatar :name="auth.user.nickname" size="lg" />
    </button>

    <BaseModal :open="open" size="lg" title="내 메뉴" @close="open = false">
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
        </li>
      </ul>
    </BaseModal>
  </template>
</template>
