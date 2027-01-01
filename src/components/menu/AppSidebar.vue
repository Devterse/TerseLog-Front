<script setup lang="ts">
import { ref } from 'vue'
import { PanelLeft } from '@lucide/vue'
import AccountMenu from '@/components/menu/AccountMenu.vue'
import AppLogo from '@/components/menu/AppLogo.vue'
import MenuTip from '@/components/menu/MenuTip.vue'
import SiteMenu from '@/components/menu/SiteMenu.vue'
import { readStored, writeStored } from '@/utils/storage'

const STORAGE_KEY = 'terselog-sidebar'

// 줄이면 아이콘만 남는다. 다음에 열어도 그대로 둔다
const mini = ref(readStored(STORAGE_KEY) === 'mini')

function toggle() {
  mini.value = !mini.value
  writeStored(STORAGE_KEY, mini.value ? 'mini' : 'full')
}
</script>

<template>
  <!-- 넓은 화면의 메뉴. 좁은 화면은 MobileMenu가 대신한다 -->
  <aside
    aria-label="메뉴"
    class="sticky top-0 z-40 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface px-2.5 pt-3.5 pb-3 transition-[width] duration-200 motion-reduce:transition-none lg:flex"
    :class="mini ? 'w-[65px]' : 'w-[272px]'"
  >
    <div class="mb-4 flex h-10 items-center gap-1.5">
      <button
        type="button"
        :aria-label="mini ? '사이드바 펼치기' : '사이드바 줄이기'"
        :aria-expanded="!mini"
        class="ml-0.5 flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-fg-2 transition-colors outline-none hover:bg-surface-2 hover:text-fg focus-visible:ring-2 focus-visible:ring-accent"
        @click="toggle"
      >
        <PanelLeft :size="19" :stroke-width="1.75" aria-hidden="true" />
        <MenuTip v-if="mini" label="펼치기" />
      </button>
      <AppLogo v-if="!mini" />
    </div>
    <div class="min-h-0 flex-1 overflow-x-hidden overflow-y-auto" :class="mini ? 'no-scrollbar' : 'thin-scroll'">
      <SiteMenu :mini="mini" />
    </div>
    <AccountMenu :mini="mini" class="mt-3 border-t border-line pt-2" />
  </aside>
</template>
