<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ChevronRight, Menu } from '@lucide/vue'
import BaseAvatar from '@/components/base/BaseAvatar.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import IconButton from '@/components/base/IconButton.vue'
import AccountMenu from '@/components/menu/AccountMenu.vue'
import AccountSheet from '@/components/menu/AccountSheet.vue'
import AppLogo from '@/components/menu/AppLogo.vue'
import NotificationBell from '@/components/menu/NotificationBell.vue'
import SiteMenu from '@/components/menu/SiteMenu.vue'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const auth = useAuthStore()
const open = ref(false)
// 메뉴 맨 아래 사용자를 눌러 내 메뉴를 보고 있는지
const showAccount = ref(false)

function openMenu() {
  showAccount.value = false
  open.value = true
}

// 다른 화면으로 옮기면 닫는다. 보고 있는 화면을 다시 누르면 주소가 그대로라 SiteMenu의 click에서도 닫는다
watch(() => route.fullPath, () => (open.value = false))
</script>

<template>
  <!-- 좁은 화면의 위쪽 줄(왼쪽은 로고, 오른쪽은 알림과 메뉴). 넓은 화면은 AppSidebar가 대신한다 -->
  <header class="glass sticky top-0 z-40 flex h-[60px] items-center gap-1 pr-2.5 pl-5 lg:hidden">
    <AppLogo class="mr-auto" />
    <NotificationBell />
    <IconButton label="메뉴" size="xl" aria-haspopup="dialog" :aria-expanded="open" @click="openMenu">
      <Menu :size="22" aria-hidden="true" />
    </IconButton>

    <BaseModal
      :open="open"
      size="lg"
      :title="showAccount ? undefined : '어디로 갈까요?'"
      :label="showAccount ? '내 메뉴' : undefined"
      @close="open = false"
    >
      <AccountSheet v-if="showAccount" @back="showAccount = false" @close="open = false" />
      <template v-else>
        <SiteMenu class="-mx-3" @click="open = false" />
        <!-- 게시판이 많아 스크롤돼도 사용자 줄은 창 아래에 남는다 -->
        <div class="sticky -bottom-6 -mx-5 mt-3 -mb-6 border-t border-line bg-elevated px-2 pt-2 pb-6 sm:-bottom-7 sm:-mx-7 sm:-mb-7 sm:px-4">
          <button
            v-if="auth.isAuthenticated && auth.user"
            type="button"
            aria-label="내 메뉴"
            class="flex min-h-[60px] w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left text-fg outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset"
            @click="showAccount = true"
          >
            <BaseAvatar :name="auth.user.nickname" size="lg" />
            <span class="min-w-0 flex-1 truncate text-base font-semibold">{{ auth.user.nickname }}</span>
            <ChevronRight :size="18" class="shrink-0 text-muted" aria-hidden="true" />
          </button>
          <AccountMenu v-else />
        </div>
      </template>
    </BaseModal>
  </header>
</template>
