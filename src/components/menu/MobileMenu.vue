<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Menu } from '@lucide/vue'
import BaseModal from '@/components/base/BaseModal.vue'
import IconButton from '@/components/base/IconButton.vue'
import AccountMenu from '@/components/menu/AccountMenu.vue'
import AppLogo from '@/components/menu/AppLogo.vue'
import BoardMenu from '@/components/menu/BoardMenu.vue'

const route = useRoute()
const open = ref(false)

// 다른 화면으로 옮기면 닫는다. 보고 있는 게시판을 다시 누르면 주소가 그대로라 BoardMenu의 click에서도 닫는다
watch(() => route.fullPath, () => (open.value = false))
</script>

<template>
  <!-- 좁은 화면의 위쪽 줄과 아래에서 올라오는 메뉴. 넓은 화면은 AppSidebar가 대신한다 -->
  <header class="glass sticky top-0 z-40 flex h-[60px] items-center justify-between pr-2.5 pl-5 lg:hidden">
    <AppLogo />
    <IconButton label="메뉴" size="xl" aria-haspopup="dialog" :aria-expanded="open" @click="open = true">
      <Menu :size="22" aria-hidden="true" />
    </IconButton>

    <BaseModal :open="open" size="lg" title="어디로 갈까요?" @close="open = false">
      <BoardMenu class="-mx-3" @click="open = false" />
      <div class="-mx-2 mt-3 border-t border-line pt-2.5"><AccountMenu /></div>
    </BaseModal>
  </header>
</template>
