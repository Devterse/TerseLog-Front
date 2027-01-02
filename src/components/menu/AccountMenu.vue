<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { ChevronsUpDown, LogIn, Moon, Sun } from '@lucide/vue'
import BaseAvatar from '@/components/base/BaseAvatar.vue'
import IconButton from '@/components/base/IconButton.vue'
import BrandPicker from '@/components/menu/BrandPicker.vue'
import { useAccountMenu } from '@/composables/useAccountMenu'
import { usePopover } from '@/composables/usePopover'
import { useAuthStore } from '@/stores/auth'

// 사이드바 맨 아래의 사용자 버튼과, 누르면 위로 뜨는 내 메뉴. 로그인한 휴대폰 화면에서는 AccountSheet가 대신한다
defineProps<{ mini?: boolean }>()

const PANEL_ID = 'account-menu'
const ROW =
  'flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-1.5 text-left text-[15px] font-medium transition-colors outline-none hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset'

const route = useRoute()
const auth = useAuthStore()
const { groups, isDark, toggleTheme } = useAccountMenu()
const open = ref(false)
const panelRef = ref<HTMLElement | null>(null)
const triggerRef = ref<HTMLElement | null>(null)
const { onShow, onHide } = usePopover(PANEL_ID, panelRef, () => (open.value = false))

const themeLabel = computed(() => (isDark.value ? '라이트 모드로 전환' : '다크 모드로 전환'))

function pick(row: (typeof groups.value)[number][number]) {
  if (!row.stay) {
    open.value = false
    // 이어서 뜨는 설정 창을 닫으면 여기로 초점이 돌아온다
    triggerRef.value?.focus()
  }
  row.action?.()
}

watch(open, (shown) => (shown ? onShow() : onHide()))
watch(() => route.fullPath, () => (open.value = false))
</script>

<template>
  <div v-if="auth.isAuthenticated && auth.user" class="relative">
    <button
      ref="triggerRef"
      type="button"
      aria-label="내 메뉴"
      :aria-controls="PANEL_ID"
      :aria-expanded="open"
      class="text-fg"
      :class="[ROW, open && 'bg-surface-2']"
      @click="open = !open"
    >
      <BaseAvatar :name="auth.user.nickname" size="md" class="-mx-1" />
      <template v-if="!mini">
        <span class="min-w-0 flex-1 truncate font-semibold">{{ auth.user.nickname }}</span>
        <ChevronsUpDown :size="16" class="shrink-0 text-muted" aria-hidden="true" />
      </template>
    </button>

    <section
      v-if="open"
      :id="PANEL_ID"
      ref="panelRef"
      tabindex="-1"
      aria-label="내 메뉴"
      class="thin-scroll absolute bottom-full left-0 mb-2 max-h-[calc(100dvh-80px)] w-[252px] overflow-y-auto rounded-2xl border border-line-strong bg-elevated p-1.5 shadow-overlay outline-none"
    >
      <p class="truncate px-3 py-2 text-[13px] text-muted">{{ auth.user.email }}</p>
      <ul v-for="(rows, index) in groups" :key="index" :class="index > 0 && 'mt-1.5 border-t border-line pt-1.5'">
        <li v-for="row in rows" :key="row.label">
          <component
            :is="row.to ? RouterLink : 'button'"
            :to="row.to"
            :type="row.to ? undefined : 'button'"
            :class="[ROW, row.danger ? 'text-danger' : 'text-fg', row.to === route.path && 'bg-surface-2 font-semibold']"
            @click="pick(row)"
          >
            <component
              :is="row.icon"
              :size="19"
              :stroke-width="1.75"
              class="shrink-0"
              :class="row.to === route.path ? 'text-accent' : !row.danger && 'text-fg-2'"
              aria-hidden="true"
            />
            <span class="flex-1">{{ row.label }}</span>
            <span v-if="row.note" class="text-[13px] text-muted">{{ row.note }}</span>
          </component>
          <BrandPicker v-if="row.brand" />
        </li>
      </ul>
    </section>
  </div>

  <!-- 회원가입은 로그인 화면에 있다 -->
  <div v-else class="flex min-h-12 items-center" :class="mini ? 'flex-col' : 'pl-1.5'">
    <IconButton v-if="mini" to="/login" label="로그인" size="xl"><LogIn :size="20" aria-hidden="true" /></IconButton>
    <RouterLink
      v-else
      to="/login"
      class="mr-auto inline-flex h-11 items-center rounded-xl px-2 text-[15px] font-semibold text-fg outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      로그인
    </RouterLink>
    <IconButton :label="themeLabel" size="xl" @click="toggleTheme()">
      <component :is="isDark ? Sun : Moon" :size="20" aria-hidden="true" />
    </IconButton>
  </div>
</template>
