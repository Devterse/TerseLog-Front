<script setup lang="ts">
import { ref } from 'vue'
import AdminBoardsPanel from '@/components/admin/AdminBoardsPanel.vue'
import AdminUsersPanel from '@/components/admin/AdminUsersPanel.vue'
import SegmentedControl from '@/components/base/SegmentedControl.vue'

type Tab = 'boards' | 'users'
const activeTab = ref<Tab>('boards')

const TABS = [
  { value: 'boards', label: '게시판' },
  { value: 'users', label: '회원' },
] as const satisfies readonly { value: Tab; label: string }[]
</script>

<template>
  <div class="mx-auto max-w-[1080px] px-4 pt-12 pb-24 sm:px-6">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-gradient pb-1 text-[28px] font-semibold leading-tight tracking-[-0.04em]">관리자 콘솔</h1>
        <p class="mt-1 text-sm text-muted">게시판 구성과 회원 권한을 관리합니다.</p>
      </div>

      <SegmentedControl
        v-model="activeTab"
        :options="TABS"
        label="관리 항목"
        mode="tabs"
        variant="boxed"
        size="md"
        tab-id-prefix="admin-tab"
        panel-id="admin-panel"
      />
    </div>

    <div id="admin-panel" role="tabpanel" :aria-labelledby="`admin-tab-${activeTab}`" class="mt-7">
      <!-- 탭을 오가도 회원 목록·페이지를 유지한다(회원 목록은 처음 열 때 한 번 불러온다) -->
      <KeepAlive>
        <AdminBoardsPanel v-if="activeTab === 'boards'" />
        <AdminUsersPanel v-else />
      </KeepAlive>
    </div>
  </div>
</template>
